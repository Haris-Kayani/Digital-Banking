import type { FastifyInstance } from "fastify";
import { listBillers } from "./bills.service";

export async function billsRoutes(app: FastifyInstance) {
  app.get("/bills/billers", { preHandler: [app.authenticate] }, async () => {
    return { billers: listBillers() };
  });
}
