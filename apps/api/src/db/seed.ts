import "dotenv/config";
import { eq } from "drizzle-orm";
import { db, pool } from "./client";
import { accounts, savingsPots, users } from "./schema";
import { hashSecret } from "../utils/crypto";
import { generateAccountNumber, generatePakistaniIban } from "../utils/iban";
import { getSystemTreasuryAccount } from "../modules/ledger/ledger.repository";
import { postJournalEntryTx } from "../modules/ledger/ledger.service";

const DEMO_MOBILE = "+923001234567";
const DEMO_MPIN = "1234";

async function seed() {
  const existing = await db.select().from(users).where(eq(users.mobile, DEMO_MOBILE)).limit(1);
  if (existing[0]) {
    console.log(`Demo user (${DEMO_MOBILE}) already seeded. Skipping.`);
    return;
  }

  const mpinHash = await hashSecret(DEMO_MPIN);
  const accountNumber = "0101849201744921";
  const iban = generatePakistaniIban(accountNumber);

  await db.transaction(async (tx) => {
    const treasury = await getSystemTreasuryAccount(tx);

    const [merchantAccount] = await tx
      .insert(accounts)
      .values({
        userId: null,
        kind: "SYSTEM_MERCHANT",
        label: "Merchant Settlement Pool",
        accountNumber: "0000000000000002",
        iban: null,
        currency: "PKR",
        balancePaisa: 0n,
        status: "ACTIVE",
      })
      .onConflictDoNothing()
      .returning();

    const settlementId =
      merchantAccount?.id ??
      (
        await tx
          .select()
          .from(accounts)
          .where(eq(accounts.accountNumber, "0000000000000002"))
          .limit(1)
      )[0]!.id;

    const [user] = await tx
      .insert(users)
      .values({
        fullName: "Haris Kayani",
        email: "haris.kayani@example.pk",
        mobile: DEMO_MOBILE,
        cnic: "61101-4829103-7",
        cnicIssueDate: "2021-06-15",
        mpinHash,
        raastId: DEMO_MOBILE,
      })
      .returning();

    if (!user) throw new Error("Failed to seed demo user");

    const [mainAccount] = await tx
      .insert(accounts)
      .values({
        userId: user.id,
        kind: "CUSTOMER_MAIN",
        label: "Primary PKR Account",
        accountNumber,
        iban,
        currency: "PKR",
        balancePaisa: 0n,
        status: "ACTIVE",
      })
      .returning();

    if (!mainAccount) throw new Error("Failed to seed demo account");

    // 1. Opening / Salary credit: +PKR 325,000.00
    await postJournalEntryTx(tx, {
      category: "RAAST_TRANSFER",
      title: "Salary Credit",
      counterparty: "Raast IBFT • Islamabad",
      note: "Monthly salary deposit",
      createdByUserId: user.id,
      legs: [
        { accountId: treasury.id, amountPaisa: -32_500_000n },
        { accountId: mainAccount.id, amountPaisa: 32_500_000n },
      ],
    });

    // 2. Incoming Raast from Ahmed Raza: +PKR 18,500.00
    await postJournalEntryTx(tx, {
      category: "RAAST_TRANSFER",
      title: "Raast from Ahmed Raza",
      counterparty: "Ahmed Raza • +92 321-5550192",
      note: "Dinner split & weekend trip",
      createdByUserId: user.id,
      legs: [
        { accountId: treasury.id, amountPaisa: -1_850_000n },
        { accountId: mainAccount.id, amountPaisa: 1_850_000n },
      ],
    });

    // 3. IESCO Electricity Bill: -PKR 14,820.00
    await postJournalEntryTx(tx, {
      category: "BILL_PAYMENT",
      title: "IESCO Electricity",
      counterparty: "IESCO • Ref 08142110928311",
      note: "December electricity bill",
      createdByUserId: user.id,
      legs: [
        { accountId: mainAccount.id, amountPaisa: -1_482_000n },
        { accountId: settlementId, amountPaisa: 1_482_000n },
      ],
    });

    // 4. PTCL Flash Fiber: -PKR 6,180.00
    await postJournalEntryTx(tx, {
      category: "BILL_PAYMENT",
      title: "PTCL Flash Fiber",
      counterparty: "PTCL • 50 Mbps Home",
      note: "Monthly broadband",
      createdByUserId: user.id,
      legs: [
        { accountId: mainAccount.id, amountPaisa: -618_000n },
        { accountId: settlementId, amountPaisa: 618_000n },
      ],
    });

    // 5. Jazz Prepaid Top-up: -PKR 1,500.00
    await postJournalEntryTx(tx, {
      category: "MOBILE_TOPUP",
      title: "Jazz Mobile Load",
      counterparty: "Jazz • +92 300-1234567",
      note: "Prepaid bundle top-up",
      createdByUserId: user.id,
      legs: [
        { accountId: mainAccount.id, amountPaisa: -150_000n },
        { accountId: settlementId, amountPaisa: 150_000n },
      ],
    });

    // 6. Create Savings Pots & seed transfers
    const [emergencyAcc] = await tx
      .insert(accounts)
      .values({
        userId: user.id,
        kind: "SAVINGS_POT",
        label: "Pot: Emergency Fund",
        accountNumber: generateAccountNumber("0901"),
        iban: null,
        currency: "PKR",
        balancePaisa: 0n,
        status: "ACTIVE",
      })
      .returning();

    const [travelAcc] = await tx
      .insert(accounts)
      .values({
        userId: user.id,
        kind: "SAVINGS_POT",
        label: "Pot: Northern Areas Trip",
        accountNumber: generateAccountNumber("0901"),
        iban: null,
        currency: "PKR",
        balancePaisa: 0n,
        status: "ACTIVE",
      })
      .returning();

    await tx.insert(savingsPots).values([
      {
        userId: user.id,
        accountId: emergencyAcc!.id,
        name: "Emergency Fund",
        icon: "shield",
        targetAmountPaisa: 10_000_000n, // PKR 100,000
      },
      {
        userId: user.id,
        accountId: travelAcc!.id,
        name: "Hunza Trip",
        icon: "plane",
        targetAmountPaisa: 5_000_000n, // PKR 50,000
      },
    ]);

    // Fund Emergency Fund: PKR 55,000
    await postJournalEntryTx(tx, {
      category: "POT_TRANSFER",
      title: "Saved to Emergency Fund",
      counterparty: "Emergency Fund Pot",
      note: "Monthly emergency savings",
      createdByUserId: user.id,
      legs: [
        { accountId: mainAccount.id, amountPaisa: -5_500_000n },
        { accountId: emergencyAcc!.id, amountPaisa: 5_500_000n },
      ],
    });

    // Fund Hunza Trip: PKR 17,500 -> leaves main balance at PKR 248,500.00!
    await postJournalEntryTx(tx, {
      category: "POT_TRANSFER",
      title: "Saved to Hunza Trip",
      counterparty: "Hunza Trip Pot",
      note: "Spring travel goal",
      createdByUserId: user.id,
      legs: [
        { accountId: mainAccount.id, amountPaisa: -1_750_000n },
        { accountId: travelAcc!.id, amountPaisa: 1_750_000n },
      ],
    });
  });

  console.log(`Seeded demo account: mobile=${DEMO_MOBILE}, mpin=${DEMO_MPIN}, iban=${iban}`);
}

seed()
  .then(async () => {
    await pool.end();
  })
  .catch(async (err) => {
    console.error("Seed failed:", err);
    await pool.end();
    process.exit(1);
  });
