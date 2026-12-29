import { eq } from "drizzle-orm";
import type { TransactionCategory } from "@ubank/shared";
import { db } from "../../db/client";
import { accounts, journalEntries, ledgerLines } from "../../db/schema";
import { executeIdempotentTx } from "../../plugins/idempotency";
import { generateReference } from "../../utils/crypto";
import {
  InsufficientFundsError,
  NotFoundError,
  ValidationError,
} from "../../utils/errors";
import {
  type DbOrTx,
  lockAccountsForUpdate,
  listTransactionsForAccount,
} from "./ledger.repository";

export interface LedgerLeg {
  accountId: string;
  /** Signed amount in paisa: negative = debit, positive = credit. */
  amountPaisa: bigint;
}

export interface PostJournalInput {
  reference?: string;
  category: TransactionCategory;
  title: string;
  counterparty: string;
  note?: string | null;
  createdByUserId?: string | null;
  legs: LedgerLeg[];
}

export interface PostedJournalResult {
  journalEntryId: string;
  reference: string;
  createdAt: string;
  balancesByAccountId: Record<string, string>;
}

/**
 * Posts an atomic double-entry journal inside an existing DB transaction.
 * Enforces:
 *   1. At least 2 legs, all non-zero.
 *   2. Exact zero-sum invariant across all legs.
 *   3. Row-level locking (SELECT ... FOR UPDATE) in deterministic account ID order.
 *   4. Non-negative balance invariant for customer-owned accounts.
 */
export async function postJournalEntryTx(
  tx: DbOrTx,
  input: PostJournalInput,
): Promise<PostedJournalResult> {
  if (input.legs.length < 2) {
    throw new ValidationError("Double-entry journal requires at least two legs");
  }

  let sum = 0n;
  for (const leg of input.legs) {
    if (leg.amountPaisa === 0n) {
      throw new ValidationError("Ledger leg amount must be non-zero");
    }
    sum += leg.amountPaisa;
  }
  if (sum !== 0n) {
    throw new ValidationError("Double-entry invariant violated: sum of legs must equal zero");
  }

  const lockedAccounts = await lockAccountsForUpdate(
    tx,
    input.legs.map((l) => l.accountId),
  );
  const accountMap = new Map(lockedAccounts.map((a) => [a.id, a]));

  for (const leg of input.legs) {
    if (!accountMap.has(leg.accountId)) {
      throw new NotFoundError(`Account not found: ${leg.accountId}`);
    }
  }

  const runningBalances = new Map<string, bigint>();
  for (const acc of lockedAccounts) {
    runningBalances.set(acc.id, acc.balancePaisa);
  }

  const computedLegs: Array<{ accountId: string; amountPaisa: bigint; balanceAfterPaisa: bigint }> =
    [];

  for (const leg of input.legs) {
    const acc = accountMap.get(leg.accountId)!;
    const isCustomerAccount = acc.kind === "CUSTOMER_MAIN" || acc.kind === "SAVINGS_POT";
    if (isCustomerAccount && acc.status !== "ACTIVE") {
      throw new ValidationError(`Account ${acc.label} is not active`);
    }

    const nextBalance = (runningBalances.get(leg.accountId) ?? 0n) + leg.amountPaisa;
    if (isCustomerAccount && nextBalance < 0n) {
      throw new InsufficientFundsError();
    }

    runningBalances.set(leg.accountId, nextBalance);
    computedLegs.push({
      accountId: leg.accountId,
      amountPaisa: leg.amountPaisa,
      balanceAfterPaisa: nextBalance,
    });
  }

  const reference = input.reference ?? generateReference();
  const [entry] = await tx
    .insert(journalEntries)
    .values({
      reference,
      category: input.category,
      title: input.title,
      counterparty: input.counterparty,
      note: input.note ?? null,
      createdByUserId: input.createdByUserId ?? null,
    })
    .returning();

  if (!entry) {
    throw new Error("Failed to insert journal entry");
  }

  await tx.insert(ledgerLines).values(
    computedLegs.map((leg) => ({
      journalEntryId: entry.id,
      accountId: leg.accountId,
      amountPaisa: leg.amountPaisa,
      balanceAfterPaisa: leg.balanceAfterPaisa,
    })),
  );

  for (const [accountId, newBalance] of runningBalances.entries()) {
    await tx
      .update(accounts)
      .set({ balancePaisa: newBalance })
      .where(eq(accounts.id, accountId));
  }

  const balancesByAccountId: Record<string, string> = {};
  for (const [accountId, bal] of runningBalances.entries()) {
    balancesByAccountId[accountId] = bal.toString();
  }

  return {
    journalEntryId: entry.id,
    reference: entry.reference,
    createdAt: entry.createdAt.toISOString(),
    balancesByAccountId,
  };
}

/**
 * Transfers paisa between two accounts with optional idempotency key support.
 */
export async function transferBetweenAccounts(params: {
  fromAccountId: string;
  toAccountId: string;
  amountPaisa: bigint;
  category: TransactionCategory;
  title: string;
  counterparty: string;
  note?: string | null;
  actorUserId?: string | null;
  idempotency?: { userId: string; scope: string; key: string };
}) {
  if (params.amountPaisa <= 0n) {
    throw new ValidationError("Transfer amount must be positive");
  }
  if (params.fromAccountId === params.toAccountId) {
    throw new ValidationError("Source and destination accounts must differ");
  }

  return db.transaction(async (tx) => {
    const runTransfer = async () => {
      const posted = await postJournalEntryTx(tx, {
        category: params.category,
        title: params.title,
        counterparty: params.counterparty,
        note: params.note,
        createdByUserId: params.actorUserId ?? null,
        legs: [
          { accountId: params.fromAccountId, amountPaisa: -params.amountPaisa },
          { accountId: params.toAccountId, amountPaisa: params.amountPaisa },
        ],
      });
      return { statusCode: 201, body: posted as unknown as Record<string, unknown> };
    };

    if (params.idempotency) {
      const result = await executeIdempotentTx(
        tx,
        {
          userId: params.idempotency.userId,
          scope: params.idempotency.scope,
          key: params.idempotency.key,
          payload: {
            fromAccountId: params.fromAccountId,
            toAccountId: params.toAccountId,
            amountPaisa: params.amountPaisa.toString(),
            note: params.note ?? null,
          },
        },
        runTransfer,
      );
      return {
        replayed: result.replayed,
        result: result.body as unknown as PostedJournalResult,
      };
    }

    const { body } = await runTransfer();
    return {
      replayed: false,
      result: body as unknown as PostedJournalResult,
    };
  });
}

export async function getAccountTransactions(accountId: string, limit = 25) {
  const rows = await listTransactionsForAccount(accountId, limit);
  return rows.map((row) => ({
    id: row.journalId,
    reference: row.reference,
    title: row.title,
    counterparty: row.counterparty,
    category: row.category as TransactionCategory,
    direction: row.amountPaisa >= 0n ? ("CREDIT" as const) : ("DEBIT" as const),
    amountPaisa: (row.amountPaisa < 0n ? -row.amountPaisa : row.amountPaisa).toString(),
    balanceAfterPaisa: row.balanceAfterPaisa.toString(),
    note: row.note,
    createdAt: row.createdAt.toISOString(),
  }));
}
