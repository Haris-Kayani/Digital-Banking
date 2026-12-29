import type { FastifyInstance } from "fastify";
import { z } from "zod";
import { findPrimaryAccountByUserId } from "../accounts/accounts.repository";
import { NotFoundError } from "../../utils/errors";
import { getAccountTransactions } from "./ledger.service";

const listQuerySchema = z.object({
  limit: z.coerce.number().int().min(1).max(100).default(25),
});

export async function ledgerRoutes(app: FastifyInstance) {
  app.get(
    "/transactions",
    { preHandler: [app.authenticate] },
    async (request) => {
      const { limit } = listQuerySchema.parse(request.query);
      const account = await findPrimaryAccountByUserId(request.user.sub);
      if (!account) {
        throw new NotFoundError("Primary account not found");
      }
      const transactions = await getAccountTransactions(account.id, limit);
      return { transactions };
    },
  );
}
