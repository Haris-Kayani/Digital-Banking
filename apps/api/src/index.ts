import { buildApp } from "./app";
import { env } from "./config/env";
import { pool } from "./db/client";

async function start() {
  const app = await buildApp();

  const shutdown = async () => {
    app.log.info("Shutting down server...");
    await app.close();
    await pool.end();
    process.exit(0);
  };

  process.on("SIGINT", shutdown);
  process.on("SIGTERM", shutdown);

  await app.listen({ port: env.PORT, host: env.HOST });
}

start().catch((err) => {
  console.error("Failed to start API server:", err);
  process.exit(1);
});
