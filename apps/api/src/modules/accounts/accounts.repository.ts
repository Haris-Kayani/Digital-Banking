import { and, eq } from "drizzle-orm";
import { db } from "../../db/client";
import { accounts, users } from "../../db/schema";

export async function findPrimaryAccountByUserId(userId: string) {
  const rows = await db
    .select()
    .from(accounts)
    .where(and(eq(accounts.userId, userId), eq(accounts.kind, "CUSTOMER_MAIN")))
    .limit(1);
  return rows[0] ?? null;
}

export async function findUserById(userId: string) {
  const rows = await db.select().from(users).where(eq(users.id, userId)).limit(1);
  return rows[0] ?? null;
}
