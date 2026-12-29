import { eq, sql } from "drizzle-orm";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { db, pool } from "../src/db/client";
import { runMigrations } from "../src/db/migrate";
import { accounts, journalEntries, ledgerLines, users } from "../src/db/schema";
import { getSystemTreasuryAccount } from "../src/modules/ledger/ledger.repository";
import { postJournalEntryTx, transferBetweenAccounts } from "../src/modules/ledger/ledger.service";
import { hashSecret, randomToken } from "../src/utils/crypto";
import { ConflictError, InsufficientFundsError, ValidationError } from "../src/utils/errors";
import { generateAccountNumber, generatePakistaniIban } from "../src/utils/iban";

describe("Double-entry ledger invariants (PostgreSQL)", () => {
  let testUserId: string;
  let mainAccountId: string;
  let potAccountId: string;

  beforeAll(async () => {
    await runMigrations();

    const suffix = randomToken(4);
    const mobile = `+9230${String(Math.floor(10000000 + Math.random() * 89999999))}`;
    const cnic = `61101-${String(Math.floor(1000000 + Math.random() * 8999999))}-1`;
    const [user] = await db
      .insert(users)
      .values({
        fullName: "Ledger Test User",
        email: `ledger-${suffix}@example.pk`,
        mobile,
        cnic,
        cnicIssueDate: "2020-01-01",
        mpinHash: await hashSecret("1234"),
        raastId: mobile,
      })
      .returning();

    testUserId = user!.id;

    const mainNum = generateAccountNumber("0101");
    const [mainAcc] = await db
      .insert(accounts)
      .values({
        userId: testUserId,
        kind: "CUSTOMER_MAIN",
        label: "Test Main",
        accountNumber: mainNum,
        iban: generatePakistaniIban(mainNum),
        currency: "PKR",
        balancePaisa: 0n,
        status: "ACTIVE",
      })
      .returning();
    mainAccountId = mainAcc!.id;

    const [potAcc] = await db
      .insert(accounts)
      .values({
        userId: testUserId,
        kind: "SAVINGS_POT",
        label: "Test Pot",
        accountNumber: generateAccountNumber("0901"),
        iban: null,
        currency: "PKR",
        balancePaisa: 0n,
        status: "ACTIVE",
      })
      .returning();
    potAccountId = potAcc!.id;

    const treasury = await getSystemTreasuryAccount();
    await transferBetweenAccounts({
      fromAccountId: treasury.id,
      toAccountId: mainAccountId,
      amountPaisa: 1_000_000n, // PKR 10,000.00
      category: "WELCOME_CREDIT",
      title: "Test Funding",
      counterparty: "Treasury",
      actorUserId: testUserId,
    });
  });

  afterAll(async () => {
    if (testUserId) {
      await db.delete(journalEntries).where(eq(journalEntries.createdByUserId, testUserId));
      await db.delete(users).where(eq(users.id, testUserId));
    }
    await pool.end();
  });

  it("rejects unbalanced journal entries (sum of lines != 0)", async () => {
    await expect(
      db.transaction(async (tx) => {
        await postJournalEntryTx(tx, {
          category: "OTHER",
          title: "Unbalanced",
          counterparty: "Test",
          legs: [
            { accountId: mainAccountId, amountPaisa: -500_00n },
            { accountId: potAccountId, amountPaisa: 400_00n },
          ],
        });
      }),
    ).rejects.toThrow(ValidationError);
  });

  it("transfers funds atomically and enforces sum(ledger_lines) = 0", async () => {
    const { replayed, result } = await transferBetweenAccounts({
      fromAccountId: mainAccountId,
      toAccountId: potAccountId,
      amountPaisa: 250_000n, // PKR 2,500.00
      category: "POT_TRANSFER",
      title: "Pot Deposit",
      counterparty: "Test Pot",
      actorUserId: testUserId,
    });

    expect(replayed).toBe(false);
    expect(result.balancesByAccountId[mainAccountId]).toBe("750000");
    expect(result.balancesByAccountId[potAccountId]).toBe("250000");

    const sumRow = await db
      .select({ total: sql<string>`SUM(${ledgerLines.amountPaisa})` })
      .from(ledgerLines)
      .where(eq(ledgerLines.journalEntryId, result.journalEntryId));

    expect(BigInt(sumRow[0]!.total)).toBe(0n);
  });

  it("rejects transfers exceeding available balance without mutating accounts", async () => {
    await expect(
      transferBetweenAccounts({
        fromAccountId: mainAccountId,
        toAccountId: potAccountId,
        amountPaisa: 9_999_999n,
        category: "POT_TRANSFER",
        title: "Overdraft attempt",
        counterparty: "Test Pot",
        actorUserId: testUserId,
      }),
    ).rejects.toThrow(InsufficientFundsError);

    const [main] = await db.select().from(accounts).where(eq(accounts.id, mainAccountId));
    expect(main!.balancePaisa).toBe(750_000n);
  });

  it("replays identical result for duplicate Idempotency-Key without double-debiting", async () => {
    const key = `idem-${randomToken(8)}`;

    const first = await transferBetweenAccounts({
      fromAccountId: mainAccountId,
      toAccountId: potAccountId,
      amountPaisa: 100_000n, // PKR 1,000.00
      category: "POT_TRANSFER",
      title: "Idempotent Deposit",
      counterparty: "Test Pot",
      actorUserId: testUserId,
      idempotency: { userId: testUserId, scope: "TEST_TRANSFER", key },
    });

    const second = await transferBetweenAccounts({
      fromAccountId: mainAccountId,
      toAccountId: potAccountId,
      amountPaisa: 100_000n,
      category: "POT_TRANSFER",
      title: "Idempotent Deposit",
      counterparty: "Test Pot",
      actorUserId: testUserId,
      idempotency: { userId: testUserId, scope: "TEST_TRANSFER", key },
    });

    expect(first.replayed).toBe(false);
    expect(second.replayed).toBe(true);
    expect(second.result.journalEntryId).toBe(first.result.journalEntryId);
    expect(second.result.reference).toBe(first.result.reference);

    const [main] = await db.select().from(accounts).where(eq(accounts.id, mainAccountId));
    expect(main!.balancePaisa).toBe(650_000n);

    // Same key with a different payload must be rejected
    await expect(
      transferBetweenAccounts({
        fromAccountId: mainAccountId,
        toAccountId: potAccountId,
        amountPaisa: 200_000n,
        category: "POT_TRANSFER",
        title: "Idempotent Deposit",
        counterparty: "Test Pot",
        actorUserId: testUserId,
        idempotency: { userId: testUserId, scope: "TEST_TRANSFER", key },
      }),
    ).rejects.toThrow(ConflictError);
  });
});
