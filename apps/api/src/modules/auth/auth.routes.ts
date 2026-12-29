import type { FastifyInstance } from "fastify";
import {
  loginSchema,
  logoutSchema,
  refreshTokenSchema,
  signupCompleteSchema,
  signupStartSchema,
  signupVerifyOtpSchema,
} from "@ubank/shared";
import * as authService from "./auth.service";

export async function authRoutes(app: FastifyInstance) {
  app.post(
    "/auth/signup/start",
    {
      config: {
        rateLimit: {
          max: 10,
          timeWindow: "1 minute",
        },
      },
    },
    async (request, reply) => {
      const input = signupStartSchema.parse(request.body);
      const result = await authService.startSignup(app, input, request.ip);
      return reply.status(200).send(result);
    },
  );

  app.post(
    "/auth/signup/verify-otp",
    {
      config: {
        rateLimit: {
          max: 15,
          timeWindow: "1 minute",
        },
      },
    },
    async (request, reply) => {
      const input = signupVerifyOtpSchema.parse(request.body);
      const result = await authService.verifySignupOtp(input, request.ip);
      return reply.status(200).send(result);
    },
  );

  app.post(
    "/auth/signup/complete",
    {
      config: {
        rateLimit: {
          max: 10,
          timeWindow: "1 minute",
        },
      },
    },
    async (request, reply) => {
      const input = signupCompleteSchema.parse(request.body);
      const session = await authService.completeSignup(app, input, request.ip);
      return reply.status(201).send(session);
    },
  );

  app.post(
    "/auth/login",
    {
      config: {
        rateLimit: {
          max: 10,
          timeWindow: "1 minute",
        },
      },
    },
    async (request, reply) => {
      const input = loginSchema.parse(request.body);
      const session = await authService.loginWithMpin(app, input, request.ip);
      return reply.status(200).send(session);
    },
  );

  app.post("/auth/refresh", async (request, reply) => {
    const { refreshToken } = refreshTokenSchema.parse(request.body);
    const session = await authService.refreshSession(app, refreshToken);
    return reply.status(200).send(session);
  });

  app.post("/auth/logout", async (request, reply) => {
    const { refreshToken } = logoutSchema.parse(request.body);
    await authService.logoutSession(refreshToken, undefined, request.ip);
    return reply.status(204).send();
  });

  app.get("/auth/me", { preHandler: [app.authenticate] }, async (request) => {
    const user = await authService.getCurrentUser(request.user.sub);
    return { user };
  });
}
