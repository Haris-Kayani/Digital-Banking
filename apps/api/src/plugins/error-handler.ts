import type { FastifyInstance } from "fastify";
import { ZodError } from "zod";
import { AppError } from "../utils/errors";

export function registerErrorHandler(app: FastifyInstance) {
  app.setErrorHandler((err, request, reply) => {
    if (err instanceof AppError) {
      return reply.status(err.statusCode).send({
        error: {
          code: err.code,
          message: err.message,
          ...(err.details ? { details: err.details } : {}),
        },
      });
    }

    if (err instanceof ZodError) {
      const firstIssue = err.issues[0];
      return reply.status(400).send({
        error: {
          code: "VALIDATION_ERROR",
          message: firstIssue?.message ?? "Invalid request payload",
          details: {
            issues: err.issues.map((i) => ({
              path: i.path.join("."),
              message: i.message,
            })),
          },
        },
      });
    }

    const fastifyErr = err as { statusCode?: number; code?: string; message?: string };
    if (fastifyErr.statusCode === 429) {
      return reply.status(429).send({
        error: {
          code: "TOO_MANY_REQUESTS",
          message: fastifyErr.message ?? "Too many requests. Please slow down.",
        },
      });
    }

    request.log.error({ err }, "Unhandled server error");
    return reply.status(500).send({
      error: {
        code: "INTERNAL_SERVER_ERROR",
        message: "An unexpected error occurred",
      },
    });
  });
}
