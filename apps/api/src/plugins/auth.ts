import fastifyJwt from "@fastify/jwt";
import type { FastifyInstance, FastifyReply, FastifyRequest } from "fastify";
import { env } from "../config/env";
import { UnauthorizedError } from "../utils/errors";

export interface AccessTokenPayload {
  sub: string;
  mobile: string;
  type: "access";
}

declare module "@fastify/jwt" {
  interface FastifyJWT {
    payload: AccessTokenPayload;
    user: AccessTokenPayload;
  }
}

declare module "fastify" {
  interface FastifyInstance {
    authenticate: (request: FastifyRequest, reply: FastifyReply) => Promise<void>;
  }
}

export async function registerAuthPlugin(app: FastifyInstance) {
  await app.register(fastifyJwt, {
    secret: env.JWT_ACCESS_SECRET,
    sign: {
      expiresIn: env.JWT_ACCESS_TTL_SECONDS,
    },
  });

  app.decorate("authenticate", async function authenticate(request: FastifyRequest) {
    try {
      await request.jwtVerify();
      if (request.user?.type !== "access" || !request.user?.sub) {
        throw new UnauthorizedError("Invalid access token");
      }
    } catch {
      throw new UnauthorizedError("Invalid or expired session");
    }
  });
}
