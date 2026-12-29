import type { FastifyInstance } from "fastify";
import { z } from "zod";
import { createPotSchema, topUpPotSchema } from "@ubank/shared";
import * as potsService from "./pots.service";

const potParamsSchema = z.object({
  id: z.string().uuid("Invalid savings pot ID"),
});

export async function potsRoutes(app: FastifyInstance) {
  app.get("/pots", { preHandler: [app.authenticate] }, async (request) => {
    const pots = await potsService.listUserPots(request.user.sub);
    return { pots };
  });

  app.post("/pots", { preHandler: [app.authenticate] }, async (request, reply) => {
    const input = createPotSchema.parse(request.body);
    const pot = await potsService.createUserPot(request.user.sub, input, request.ip);
    return reply.status(201).send({ pot });
  });

  app.post("/pots/:id/top-up", { preHandler: [app.authenticate] }, async (request, reply) => {
    const { id } = potParamsSchema.parse(request.params);
    const input = topUpPotSchema.parse(request.body);
    const rawKey = request.headers["idempotency-key"];
    const idempotencyKey = typeof rawKey === "string" && rawKey.trim().length > 0 ? rawKey.trim() : undefined;

    const result = await potsService.topUpUserPot({
      userId: request.user.sub,
      potId: id,
      amountPaisa: input.amountPaisa,
      note: input.note,
      idempotencyKey,
      ipAddress: request.ip,
    });

    return reply.status(result.replayed ? 200 : 201).send(result);
  });
}
