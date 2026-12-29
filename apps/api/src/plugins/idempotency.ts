import { and, eq } from "drizzle-orm";
import type { NodePgDatabase } from "drizzle-orm/node-postgres";
import type * as schema from "../db/schema";
import { idempotencyKeys } from "../db/schema";
import { sha256 } from "../utils/crypto";
import { ConflictError } from "../utils/errors";

export interface IdempotentResult<T> {
  replayed: boolean;
  statusCode: number;
  body: T;
}

/**
 * Executes a state-changing callback inside an existing DB transaction with idempotency protection.
 * If (userId, scope, key) already exists:
 *  - Returns the stored response if the request payload hash matches.
 *  - Throws ConflictError if the same key is reused with a different payload.
 */
export async function executeIdempotentTx<T extends Record<string, unknown>>(
  tx: NodePgDatabase<typeof schema>,
  params: {
    userId: string;
    scope: string;
    key: string;
    payload: unknown;
  },
  work: () => Promise<{ statusCode: number; body: T }>,
): Promise<IdempotentResult<T>> {
  const requestHash = sha256(
    JSON.stringify(params.payload, (_k, v) => (typeof v === "bigint" ? v.toString() : v)),
  );

  const existing = await tx
    .select()
    .from(idempotencyKeys)
    .where(
      and(
        eq(idempotencyKeys.userId, params.userId),
        eq(idempotencyKeys.scope, params.scope),
        eq(idempotencyKeys.key, params.key),
      ),
    )
    .limit(1);

  if (existing[0]) {
    if (existing[0].requestHash !== requestHash) {
      throw new ConflictError(
        "Idempotency-Key was already used with a different request payload",
        "IDEMPOTENCY_CONFLICT",
      );
    }
    return {
      replayed: true,
      statusCode: existing[0].statusCode,
      body: existing[0].responseBody as T,
    };
  }

  const result = await work();

  await tx.insert(idempotencyKeys).values({
    userId: params.userId,
    scope: params.scope,
    key: params.key,
    requestHash,
    statusCode: result.statusCode,
    responseBody: result.body,
  });

  return {
    replayed: false,
    statusCode: result.statusCode,
    body: result.body,
  };
}
