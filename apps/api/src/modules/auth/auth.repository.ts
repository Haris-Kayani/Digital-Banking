import { and, desc, eq, isNull, or } from "drizzle-orm";
import { db } from "../../db/client";
import { otpChallenges, refreshTokens, users } from "../../db/schema";

export async function findUserByMobile(mobile: string) {
  const rows = await db.select().from(users).where(eq(users.mobile, mobile)).limit(1);
  return rows[0] ?? null;
}

export async function findUserByMobileOrCnic(mobile: string, cnic: string) {
  const rows = await db
    .select()
    .from(users)
    .where(or(eq(users.mobile, mobile), eq(users.cnic, cnic)))
    .limit(1);
  return rows[0] ?? null;
}

export async function findUserByEmail(email: string) {
  const rows = await db
    .select()
    .from(users)
    .where(eq(users.email, email.toLowerCase()))
    .limit(1);
  return rows[0] ?? null;
}

export async function findUserById(userId: string) {
  const rows = await db.select().from(users).where(eq(users.id, userId)).limit(1);
  return rows[0] ?? null;
}

export async function createOtpChallenge(input: {
  mobile: string;
  cnic: string;
  cnicIssueDate: string;
  codeHash: string;
  expiresAt: Date;
}) {
  const [row] = await db.insert(otpChallenges).values(input).returning();
  return row!;
}

export async function findLatestActiveOtpChallenge(mobile: string) {
  const rows = await db
    .select()
    .from(otpChallenges)
    .where(and(eq(otpChallenges.mobile, mobile), isNull(otpChallenges.consumedAt)))
    .orderBy(desc(otpChallenges.createdAt))
    .limit(1);
  return rows[0] ?? null;
}

export async function markOtpVerified(challengeId: string, verificationToken: string) {
  const [row] = await db
    .update(otpChallenges)
    .set({ verifiedAt: new Date(), verificationToken })
    .where(eq(otpChallenges.id, challengeId))
    .returning();
  return row ?? null;
}

export async function findVerifiedChallenge(mobile: string, verificationToken: string) {
  const rows = await db
    .select()
    .from(otpChallenges)
    .where(
      and(
        eq(otpChallenges.mobile, mobile),
        eq(otpChallenges.verificationToken, verificationToken),
        isNull(otpChallenges.consumedAt),
      ),
    )
    .limit(1);
  return rows[0] ?? null;
}

export async function saveRefreshToken(input: {
  userId: string;
  tokenHash: string;
  expiresAt: Date;
}) {
  const [row] = await db.insert(refreshTokens).values(input).returning();
  return row!;
}

export async function findActiveRefreshToken(tokenHash: string) {
  const rows = await db
    .select()
    .from(refreshTokens)
    .where(and(eq(refreshTokens.tokenHash, tokenHash), isNull(refreshTokens.revokedAt)))
    .limit(1);
  return rows[0] ?? null;
}

export async function revokeRefreshTokenByHash(tokenHash: string) {
  await db
    .update(refreshTokens)
    .set({ revokedAt: new Date() })
    .where(and(eq(refreshTokens.tokenHash, tokenHash), isNull(refreshTokens.revokedAt)));
}

export async function updateUserLoginFailure(
  userId: string,
  failedLoginAttempts: number,
  lockedUntil: Date | null,
) {
  await db
    .update(users)
    .set({ failedLoginAttempts, lockedUntil, updatedAt: new Date() })
    .where(eq(users.id, userId));
}

export async function resetUserLoginFailures(userId: string) {
  await db
    .update(users)
    .set({ failedLoginAttempts: 0, lockedUntil: null, updatedAt: new Date() })
    .where(eq(users.id, userId));
}
