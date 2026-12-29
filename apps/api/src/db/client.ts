import { drizzle } from "drizzle-orm/node-postgres";
import pg from "pg";
import { env } from "../config/env";
import * as schema from "./schema";

export function createDbPool(connectionString = env.DATABASE_URL) {
  return new pg.Pool({
    connectionString,
    max: 10,
  });
}

export const pool = createDbPool();
export const db = drizzle(pool, { schema });
export type Database = typeof db;
