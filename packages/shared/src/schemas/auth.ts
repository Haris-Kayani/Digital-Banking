import { z } from "zod";
import {
  cnicIssueDateSchema,
  mpinSchema,
  otpCodeSchema,
  pkCnicSchema,
  pkMobileSchema,
} from "../validators/pk";

export const signupStartSchema = z.object({
  mobile: pkMobileSchema,
  cnic: pkCnicSchema,
  cnicIssueDate: cnicIssueDateSchema,
});

export const signupVerifyOtpSchema = z.object({
  mobile: pkMobileSchema,
  otp: otpCodeSchema,
});

export const signupCompleteSchema = z.object({
  mobile: pkMobileSchema,
  verificationToken: z.string().min(16),
  fullName: z.string().trim().min(2, "Enter your full name").max(100),
  email: z.string().trim().email("Enter a valid email address").max(120),
  mpin: mpinSchema,
});

export const loginSchema = z.object({
  mobile: pkMobileSchema,
  mpin: mpinSchema,
});

export const refreshTokenSchema = z.object({
  refreshToken: z.string().min(16),
});

export const logoutSchema = z.object({
  refreshToken: z.string().min(16),
});

export type SignupStartInput = z.infer<typeof signupStartSchema>;
export type SignupVerifyOtpInput = z.infer<typeof signupVerifyOtpSchema>;
export type SignupCompleteInput = z.infer<typeof signupCompleteSchema>;
export type LoginInput = z.infer<typeof loginSchema>;
export type RefreshTokenInput = z.infer<typeof refreshTokenSchema>;

export interface AuthUser {
  id: string;
  fullName: string;
  email: string;
  mobile: string;
  cnic: string;
  raastId: string;
  createdAt: string;
}

export interface AuthTokens {
  accessToken: string;
  refreshToken: string;
  expiresInSeconds: number;
}

export interface AuthSessionResponse {
  user: AuthUser;
  tokens: AuthTokens;
}
