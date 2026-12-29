import { and, asc, eq } from "drizzle-orm";
import { db } from "../../db/client";
import { accounts, savingsPots } from "../../db/schema";

export async function listPotsWithBalances(userId: string) {
  return db
    .select({
      id: savingsPots.id,
      accountId: savingsPots.accountId,
      name: savingsPots.name,
      icon: savingsPots.icon,
      targetAmountPaisa: savingsPots.targetAmountPaisa,
      createdAt: savingsPots.createdAt,
      balancePaisa: accounts.balancePaisa,
    })
    .from(savingsPots)
    .innerJoin(accounts, eq(savingsPots.accountId, accounts.id))
    .where(eq(savingsPots.userId, userId))
    .orderBy(asc(savingsPots.createdAt));
}

export async function findPotByIdForUser(potId: string, userId: string) {
  const rows = await db
    .select({
      id: savingsPots.id,
      accountId: savingsPots.accountId,
      name: savingsPots.name,
      icon: savingsPots.icon,
      targetAmountPaisa: savingsPots.targetAmountPaisa,
      createdAt: savingsPots.createdAt,
      balancePaisa: accounts.balancePaisa,
    })
    .from(savingsPots)
    .innerJoin(accounts, eq(savingsPots.accountId, accounts.id))
    .where(and(eq(savingsPots.id, potId), eq(savingsPots.userId, userId)))
    .limit(1);

  return rows[0] ?? null;
}
