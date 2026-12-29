import type { FastifyInstance } from "fastify";
import { getPrimaryAccountSummary } from "./accounts.service";

export async function accountsRoutes(app: FastifyInstance) {
  app.get(
    "/accounts/me",
    { preHandler: [app.authenticate] },
    async (request) => {
      const account = await getPrimaryAccountSummary(request.user.sub);
      return { account };
    },
  );
}
