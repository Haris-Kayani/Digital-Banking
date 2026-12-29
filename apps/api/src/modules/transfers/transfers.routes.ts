import type { FastifyInstance } from "fastify";
import { initiateRaastTransfer } from "./transfers.service";

export async function transfersRoutes(app: FastifyInstance) {
  app.post("/transfers/raast", { preHandler: [app.authenticate] }, async () => {
    return initiateRaastTransfer();
  });
}
