import type {
  AuthSessionResponse,
  AuthUser,
  LoginInput,
  SignupCompleteInput,
  SignupStartInput,
  SignupVerifyOtpInput,
} from "@ubank/shared";
import { apiRequest } from "../../lib/api-client";

export interface SignupStartResponse {
  challengeId: string;
  expiresInSeconds: number;
  devOtpHint?: string;
}

export interface SignupVerifyOtpResponse {
  verificationToken: string;
}

export const authApi = {
  startSignup(input: SignupStartInput) {
    return apiRequest<SignupStartResponse>("/v1/auth/signup/start", {
      method: "POST",
      body: input,
      auth: false,
    });
  },
  verifyOtp(input: SignupVerifyOtpInput) {
    return apiRequest<SignupVerifyOtpResponse>("/v1/auth/signup/verify-otp", {
      method: "POST",
      body: input,
      auth: false,
    });
  },
  completeSignup(input: SignupCompleteInput) {
    return apiRequest<AuthSessionResponse>("/v1/auth/signup/complete", {
      method: "POST",
      body: input,
      auth: false,
    });
  },
  login(input: LoginInput) {
    return apiRequest<AuthSessionResponse>("/v1/auth/login", {
      method: "POST",
      body: input,
      auth: false,
    });
  },
  logout(refreshToken: string) {
    return apiRequest<void>("/v1/auth/logout", {
      method: "POST",
      body: { refreshToken },
      auth: false,
    });
  },
  me() {
    return apiRequest<{ user: AuthUser }>("/v1/auth/me", {
      method: "GET",
      auth: true,
    });
  },
};
