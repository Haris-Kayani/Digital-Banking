import { eq } from "drizzle-orm";
import type { FastifyInstance } from "fastify";
import type {
  AuthSessionResponse,
  AuthUser,
  LoginInput,
  SignupCompleteInput,
  SignupStartInput,
  SignupVerifyOtpInput,
} from "@ubank/shared";
import { env } from "../../config/env";
import { db } from "../../db/client";
import { accounts, otpChallenges, users } from "../../db/schema";
import { recordAuditLog } from "../../plugins/audit";
import { hashSecret, randomToken, sha256, verifySecret } from "../../utils/crypto";
import {
  ConflictError,
  TooManyRequestsError,
  UnauthorizedError,
  ValidationError,
} from "../../utils/errors";
import { generateAccountNumber, generatePakistaniIban } from "../../utils/iban";
import { getSystemTreasuryAccount } from "../ledger/ledger.repository";
import { postJournalEntryTx } from "../ledger/ledger.service";
import * as authRepo from "./auth.repository";

const OTP_TTL_SECONDS = 300;
const MAX_FAILED_LOGINS = 5;
const LOCKOUT_MS = 15 * 60 * 1000;
const WELCOME_CREDIT_PAISA = 5_000_000n; // PKR 50,000.00 dev/demo opening credit

function toAuthUser(row: typeof users.$inferSelect): AuthUser {
  return {
    id: row.id,
    fullName: row.fullName,
    email: row.email,
    mobile: row.mobile,
    cnic: row.cnic,
    raastId: row.raastId,
    createdAt: row.createdAt.toISOString(),
  };
}

async function issueSession(
  app: FastifyInstance,
  user: typeof users.$inferSelect,
): Promise<AuthSessionResponse> {
  const accessToken = app.jwt.sign({
    sub: user.id,
    mobile: user.mobile,
    type: "access",
  });

  const refreshToken = randomToken(40);
  const expiresAt = new Date(Date.now() + env.JWT_REFRESH_TTL_SECONDS * 1000);

  await authRepo.saveRefreshToken({
    userId: user.id,
    tokenHash: sha256(refreshToken),
    expiresAt,
  });

  return {
    user: toAuthUser(user),
    tokens: {
      accessToken,
      refreshToken,
      expiresInSeconds: env.JWT_ACCESS_TTL_SECONDS,
    },
  };
}

export async function startSignup(
  app: FastifyInstance,
  input: SignupStartInput,
  ipAddress?: string,
) {
  const existing = await authRepo.findUserByMobileOrCnic(input.mobile, input.cnic);
  if (existing) {
    if (existing.mobile === input.mobile) {
      throw new ConflictError("An account with this mobile number already exists");
    }
    throw new ConflictError("An account with this CNIC already exists");
  }

  const otpCode =
    env.NODE_ENV === "production"
      ? String(Math.floor(100000 + Math.random() * 900000))
      : env.DEV_FIXED_OTP;

  const codeHash = await hashSecret(otpCode);
  const expiresAt = new Date(Date.now() + OTP_TTL_SECONDS * 1000);

  const challenge = await authRepo.createOtpChallenge({
    mobile: input.mobile,
    cnic: input.cnic,
    cnicIssueDate: input.cnicIssueDate,
    codeHash,
    expiresAt,
  });

  if (env.NODE_ENV !== "production") {
    app.log.info({ mobile: input.mobile, otp: otpCode }, "Development OTP issued (SMS disabled)");
  }

  await recordAuditLog({
    action: "SIGNUP_OTP_ISSUED",
    resourceType: "otp_challenge",
    resourceId: challenge.id,
    ipAddress,
    metadata: { mobile: input.mobile },
  });

  return {
    challengeId: challenge.id,
    expiresInSeconds: OTP_TTL_SECONDS,
    ...(env.NODE_ENV !== "production" ? { devOtpHint: otpCode } : {}),
  };
}

export async function verifySignupOtp(input: SignupVerifyOtpInput, ipAddress?: string) {
  const challenge = await authRepo.findLatestActiveOtpChallenge(input.mobile);
  if (!challenge || challenge.expiresAt < new Date()) {
    throw new ValidationError("OTP has expired or was not requested. Please request a new code.");
  }

  const valid = await verifySecret(input.otp, challenge.codeHash);
  if (!valid) {
    throw new ValidationError("Invalid 6-digit OTP code");
  }

  const verificationToken = randomToken(32);
  await authRepo.markOtpVerified(challenge.id, verificationToken);

  await recordAuditLog({
    action: "SIGNUP_OTP_VERIFIED",
    resourceType: "otp_challenge",
    resourceId: challenge.id,
    ipAddress,
    metadata: { mobile: input.mobile },
  });

  return { verificationToken };
}

export async function completeSignup(
  app: FastifyInstance,
  input: SignupCompleteInput,
  ipAddress?: string,
): Promise<AuthSessionResponse> {
  const challenge = await authRepo.findVerifiedChallenge(input.mobile, input.verificationToken);
  if (!challenge || !challenge.verifiedAt || challenge.expiresAt < new Date()) {
    throw new ValidationError("Verification session expired. Please start sign up again.");
  }

  const existingUser = await authRepo.findUserByMobileOrCnic(challenge.mobile, challenge.cnic);
  if (existingUser) {
    throw new ConflictError("An account with this mobile number or CNIC already exists");
  }

  const existingEmail = await authRepo.findUserByEmail(input.email);
  if (existingEmail) {
    throw new ConflictError("An account with this email already exists");
  }

  const mpinHash = await hashSecret(input.mpin);
  const accountNumber = generateAccountNumber("0101");
  const iban = generatePakistaniIban(accountNumber);

  const createdUser = await db.transaction(async (tx) => {
    const [newUser] = await tx
      .insert(users)
      .values({
        fullName: input.fullName,
        email: input.email.toLowerCase(),
        mobile: challenge.mobile,
        cnic: challenge.cnic,
        cnicIssueDate: challenge.cnicIssueDate,
        mpinHash,
        raastId: challenge.mobile,
      })
      .returning();

    if (!newUser) {
      throw new Error("Failed to create user");
    }

    const [mainAccount] = await tx
      .insert(accounts)
      .values({
        userId: newUser.id,
        kind: "CUSTOMER_MAIN",
        label: "Primary PKR Account",
        accountNumber,
        iban,
        currency: "PKR",
        balancePaisa: 0n,
        status: "ACTIVE",
      })
      .returning();

    if (!mainAccount) {
      throw new Error("Failed to create primary account");
    }

    const treasury = await getSystemTreasuryAccount(tx);

    await postJournalEntryTx(tx, {
      category: "WELCOME_CREDIT",
      title: "Welcome Credit",
      counterparty: "UBank Digital Treasury",
      note: "Opening account welcome credit",
      createdByUserId: newUser.id,
      legs: [
        { accountId: treasury.id, amountPaisa: -WELCOME_CREDIT_PAISA },
        { accountId: mainAccount.id, amountPaisa: WELCOME_CREDIT_PAISA },
      ],
    });

    await tx
      .update(otpChallenges)
      .set({ consumedAt: new Date() })
      .where(eq(otpChallenges.id, challenge.id));

    return newUser;
  });

  await recordAuditLog({
    userId: createdUser.id,
    action: "USER_SIGNED_UP",
    resourceType: "user",
    resourceId: createdUser.id,
    ipAddress,
    metadata: { iban },
  });

  return issueSession(app, createdUser);
}

export async function loginWithMpin(
  app: FastifyInstance,
  input: LoginInput,
  ipAddress?: string,
): Promise<AuthSessionResponse> {
  const user = await authRepo.findUserByMobile(input.mobile);
  if (!user) {
    throw new UnauthorizedError("Invalid mobile number or MPIN");
  }

  if (user.lockedUntil && user.lockedUntil > new Date()) {
    throw new TooManyRequestsError(
      "Account temporarily locked due to failed MPIN attempts. Try again in 15 minutes.",
    );
  }

  const valid = await verifySecret(input.mpin, user.mpinHash);
  if (!valid) {
    const nextAttempts = user.failedLoginAttempts + 1;
    const lockUntil = nextAttempts >= MAX_FAILED_LOGINS ? new Date(Date.now() + LOCKOUT_MS) : null;
    await authRepo.updateUserLoginFailure(user.id, nextAttempts, lockUntil);

    await recordAuditLog({
      userId: user.id,
      action: "LOGIN_FAILED",
      resourceType: "user",
      resourceId: user.id,
      ipAddress,
      metadata: { attempts: nextAttempts, locked: Boolean(lockUntil) },
    });

    throw new UnauthorizedError("Invalid mobile number or MPIN");
  }

  if (user.failedLoginAttempts > 0 || user.lockedUntil) {
    await authRepo.resetUserLoginFailures(user.id);
  }

  await recordAuditLog({
    userId: user.id,
    action: "LOGIN_SUCCESS",
    resourceType: "user",
    resourceId: user.id,
    ipAddress,
  });

  return issueSession(app, user);
}

export async function refreshSession(
  app: FastifyInstance,
  refreshToken: string,
): Promise<AuthSessionResponse> {
  const hash = sha256(refreshToken);
  const stored = await authRepo.findActiveRefreshToken(hash);
  if (!stored || stored.expiresAt < new Date()) {
    throw new UnauthorizedError("Refresh token is invalid or expired");
  }

  const user = await authRepo.findUserById(stored.userId);
  if (!user) {
    throw new UnauthorizedError("Account not found");
  }

  await authRepo.revokeRefreshTokenByHash(hash);
  return issueSession(app, user);
}

export async function logoutSession(refreshToken: string, userId?: string, ipAddress?: string) {
  await authRepo.revokeRefreshTokenByHash(sha256(refreshToken));
  if (userId) {
    await recordAuditLog({
      userId,
      action: "LOGOUT",
      resourceType: "user",
      resourceId: userId,
      ipAddress,
    });
  }
}

export async function getCurrentUser(userId: string): Promise<AuthUser> {
  const user = await authRepo.findUserById(userId);
  if (!user) {
    throw new UnauthorizedError("Account not found");
  }
  return toAuthUser(user);
}
