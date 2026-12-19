import "server-only";

import { createSupabaseServerClient } from "@/lib/supabase/server";
import { sanitizeAuditMetadata } from "@/lib/auth/roles";
import { isSupabaseConfigured } from "@/lib/env";

interface AuditLogEntry {
  actorId: string | null;
  action: string;
  entityType: string;
  entityId?: string | null;
  propertyId?: string | null;
  metadata?: Record<string, unknown>;
}

/**
 * Records an immutable administrative audit event.
 * Strips passwords, tokens, API keys, and guest PII before persisting.
 */
export async function writeActivityLog(entry: AuditLogEntry): Promise<void> {
  if (!isSupabaseConfigured()) {
    return;
  }

  const supabase = await createSupabaseServerClient();
  const safeMetadata = entry.metadata
    ? sanitizeAuditMetadata(entry.metadata)
    : {};

  await supabase.from("activity_logs").insert({
    actor_id: entry.actorId,
    action: entry.action,
    entity_type: entry.entityType,
    entity_id: entry.entityId ?? null,
    property_id: entry.propertyId ?? null,
    metadata: safeMetadata,
  });
}
