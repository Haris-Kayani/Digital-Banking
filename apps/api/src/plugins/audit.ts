import { db } from "../db/client";
import { auditLogs } from "../db/schema";

export interface AuditEntryInput {
  userId?: string | null;
  action: string;
  resourceType: string;
  resourceId?: string | null;
  ipAddress?: string | null;
  metadata?: Record<string, unknown>;
}

export async function recordAuditLog(input: AuditEntryInput): Promise<void> {
  await db.insert(auditLogs).values({
    userId: input.userId ?? null,
    action: input.action,
    resourceType: input.resourceType,
    resourceId: input.resourceId ?? null,
    ipAddress: input.ipAddress ?? null,
    metadata: input.metadata ?? null,
  });
}
