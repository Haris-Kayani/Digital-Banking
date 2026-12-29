import cors from "@fastify/cors";
import Fastify from "fastify";
import { env } from "./config/env";
import { accountsRoutes } from "./modules/accounts/accounts.routes";
import { authRoutes } from "./modules/auth/auth.routes";
import { billsRoutes } from "./modules/bills/bills.routes";
import { ledgerRoutes } from "./modules/ledger/ledger.routes";
import { potsRoutes } from "./modules/pots/pots.routes";
import { transfersRoutes } from "./modules/transfers/transfers.routes";
import { registerAuthPlugin } from "./plugins/auth";
import { registerErrorHandler } from "./plugins/error-handler";
import { registerRateLimit } from "./plugins/rate-limit";

export async function buildApp(options?: { logger?: boolean }) {
  const app = Fastify({
    logger:
      options?.logger === false
        ? false
        : {
            level: env.NODE_ENV === "test" ? "silent" : "info",
            transport:
              env.NODE_ENV === "development"
                ? { target: "pino-pretty", options: { colorize: true } }
                : undefined,
          },
  });

  await app.register(cors, {
    origin: env.CORS_ORIGIN === "*" ? true : env.CORS_ORIGIN.split(","),
    credentials: true,
  });

  await registerRateLimit(app);
  await registerAuthPlugin(app);
  registerErrorHandler(app);

  app.get("/health", async () => ({
    status: "ok",
    service: "ubank-digital-api",
    timestamp: new Date().toISOString(),
  }));

  await app.register(
    async (v1) => {
      await v1.register(authRoutes);
      await v1.register(accountsRoutes);
      await v1.register(ledgerRoutes);
      await v1.register(potsRoutes);
      await v1.register(transfersRoutes);
      await v1.register(billsRoutes);
    },
    { prefix: "/v1" },
  );

  return app;
}
