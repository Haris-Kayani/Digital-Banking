import { desc, eq, inArray, sql } from "drizzle-orm";
import type { NodePgDatabase } from "drizzle-orm/node-postgres";
import { db } from "../../db/client";
import * as schema from "../../db/schema";
import { accounts, journalEntries, ledgerLines } from "../../db/schema";

export type DbOrTx = NodePgDatabase<typeof schema>;

export async function lockAccountsForUpdate(tx: DbOrTx, accountIds: string[]) {
  const uniqueSortedIds = [...new Set(accountIds)].sort();
  const rows = await tx
    .select()
    .from(accounts)
    .where(inArray(accounts.id, uniqueSortedIds))
    .orderBy(accounts.id)
    .for("update");
  return rows;
}

export async function getSystemTreasuryAccount(tx: DbOrTx = db) {
  const existing = await tx
    .select()
    .from(accounts)
    .where(eq(accounts.kind, "SYSTEM_TREASURY"))
    .limit(1);

  if (existing[0]) return existing[0];

  const [created] = await tx
    .insert(accounts)
    .values({
      userId: null,
      kind: "SYSTEM_TREASURY",
      label: "UBank System Treasury",
      accountNumber: "0000000000000001",
      iban: null,
      currency: "PKR",
      balancePaisa: 0n,
      status: "ACTIVE",
    })
    .onConflictDoNothing()
    .returning();

  if (created) return created;

  const retry = await tx
    .select()
    .from(accounts)
    .where(eq(accounts.kind, "SYSTEM_TREASURY"))
    .limit(1);

  if (!retry[0]) {
    throw new Error("Failed to initialize system treasury account");
  }
  return retry[0];
}

export async function listTransactionsForAccount(accountId: string, limit = 25) {
  const rows = await db
    .select({
      lineId: ledgerLines.id,
      amountPaisa: ledgerLines.amountPaisa,
      balanceAfterPaisa: ledgerLines.balanceAfterPaisa,
      createdAt: ledgerLines.createdAt,
      journalId: journalEntries.id,
      reference: journalEntries.reference,
      category: journalEntries.category,
      title: journalEntries.title,
      counterparty: journalEntries.counterparty,
      note: journalEntries.note,
    })
    .from(ledgerLines)
    .innerJoin(journalEntries, eq(ledgerLines.journalEntryId, journalEntries.id))
    .where(eq(ledgerLines.accountId, accountId))
    .orderBy(desc(ledgerLines.createdAt))
    .limit(limit);

  return rows;
}

export async function getMonthlyAccountFlow(accountId: string) {
  const result = await db
    .select({
      incoming: sql<string>`COALESCE(SUM(CASE WHEN ${ledgerLines.amountPaisa} > 0 THEN ${ledgerLines.amountPaisa} ELSE 0 END), 0)`,
      outgoing: sql<string>`COALESCE(SUM(CASE WHEN ${ledgerLines.amountPaisa} < 0 THEN -${ledgerLines.amountPaisa} ELSE 0 END), 0)`,
    })
    .from(ledgerLines)
    .where(
      sql`${ledgerLines.accountId} = ${accountId} AND ${ledgerLines.createdAt} >= date_trunc('month', now())`,
    );

  return {
    monthlyIncomingPaisa: BigInt(result[0]?.incoming ?? "0"),
    monthlySpentPaisa: BigInt(result[0]?.outgoing ?? "0"),
  };
}
