import "server-only";

import { NextResponse } from "next/server";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import {
  DEFAULT_SMOOBU_ACCOUNT_ID,
  getSmoobuCredentials,
} from "@/lib/integrations/smoobu/config";
import { smoobuWebhookPayloadSchema } from "@/lib/integrations/smoobu/schemas";
import { buildWebhookEventKey } from "@/lib/integrations/smoobu/reservation-normalizer";

const MAX_BODY_BYTES = 64 * 1024;
const RATE_LIMIT_WINDOW_MS = 60_000;
const RATE_LIMIT_MAX_REQUESTS = 120;

const SUPPORTED_ACTIONS = new Set([
  "newReservation",
  "updateReservation",
  "cancelReservation",
  "deleteReservation",
]);

let windowStartMs = 0;
let windowCount = 0;

function checkIsolateRateLimit(nowMs = Date.now()): boolean {
  if (nowMs - windowStartMs >= RATE_LIMIT_WINDOW_MS) {
    windowStartMs = nowMs;
    windowCount = 1;
    return true;
  }
  windowCount += 1;
  return windowCount <= RATE_LIMIT_MAX_REQUESTS;
}

function timingSafeEqualString(a: string, b: string): boolean {
  const enc = new TextEncoder();
  const ab = enc.encode(a);
  const bb = enc.encode(b);
  if (ab.length !== bb.length) return false;
  let diff = 0;
  for (let i = 0; i < ab.length; i += 1) diff |= ab[i] ^ bb[i];
  return diff === 0;
}

/**
 * Shared durable Smoobu webhook ingestion handler.
 *
 * Smoobu outbound webhooks do NOT support custom headers (`x-webhook-secret`)
 * or native HMAC payload signatures. The primary Smoobu-compatible integration
 * pattern is a secret callback path token:
 *   POST /api/webhooks/smoobu/<SMOOBU_WEBHOOK_SECRET>
 *
 * For backward compatibility, `x-webhook-secret` header and `?token=` query
 * parameter are also accepted. All events are treated as untrusted hints;
 * authoritative reservation data is always fetched via the HMAC-signed API.
 */
export async function handleSmoobuWebhookRequest(
  request: Request,
  pathToken?: string
): Promise<Response> {
  const creds = getSmoobuCredentials();
  if (!creds?.webhookSecret) {
    return NextResponse.json(
      { ok: false, error: "webhook_not_configured" },
      { status: 503 }
    );
  }

  if (!checkIsolateRateLimit()) {
    return NextResponse.json(
      { ok: false, error: "rate_limited" },
      { status: 429, headers: { "Retry-After": "60" } }
    );
  }

  const contentType = request.headers.get("content-type") ?? "";
  if (!contentType.toLowerCase().includes("application/json")) {
    return NextResponse.json(
      { ok: false, error: "invalid_content_type" },
      { status: 415 }
    );
  }

  const url = new URL(request.url);
  const providedSecret =
    (pathToken && pathToken.trim()) ||
    request.headers.get("x-webhook-secret") ||
    url.searchParams.get("token") ||
    "";

  if (!providedSecret || !timingSafeEqualString(providedSecret, creds.webhookSecret)) {
    return NextResponse.json(
      { ok: false, error: "unauthorized" },
      { status: 401 }
    );
  }

  const rawBody = await request.text();
  if (rawBody.length > MAX_BODY_BYTES) {
    return NextResponse.json(
      { ok: false, error: "payload_too_large" },
      { status: 413 }
    );
  }

  let json: unknown;
  try {
    json = JSON.parse(rawBody);
  } catch {
    return NextResponse.json(
      { ok: false, error: "invalid_json" },
      { status: 400 }
    );
  }

  const parsed = smoobuWebhookPayloadSchema.safeParse(json);
  if (!parsed.success) {
    return NextResponse.json(
      { ok: false, error: "invalid_payload" },
      { status: 400 }
    );
  }

  const { action, user, data } = parsed.data;
  const externalResourceId = data?.id != null ? String(data.id) : null;
  const externalUpdatedAt =
    (data?.modifiedAt as string | null | undefined) ??
    (data?.["modified-at"] as string | null | undefined) ??
    (data?.["updated-at"] as string | null | undefined) ??
    null;

  const eventKey = buildWebhookEventKey({
    action,
    externalResourceId,
    externalUpdatedAt,
  });

  const processingStatus = SUPPORTED_ACTIONS.has(action) ? "pending" : "ignored";

  try {
    const supabase = createSupabaseAdminClient();

    // Reject callbacks claiming a different Smoobu account ID when known
    if (user != null) {
      const { data: acct } = await supabase
        .from("integration_accounts")
        .select("external_account_id")
        .eq("id", DEFAULT_SMOOBU_ACCOUNT_ID)
        .maybeSingle();

      if (
        acct?.external_account_id &&
        String(acct.external_account_id) !== String(user)
      ) {
        return NextResponse.json(
          { ok: false, error: "account_mismatch" },
          { status: 403 }
        );
      }
    }

    // Minimal envelope stored — authoritative guest data fetched via HMAC API
    const { error } = await supabase.from("webhook_events").insert({
      integration_account_id: DEFAULT_SMOOBU_ACCOUNT_ID,
      event_key: eventKey,
      action,
      external_resource_id: externalResourceId,
      verification_status: "verified",
      processing_status: processingStatus,
      payload: {
        action,
        user: user != null ? String(user) : null,
        resourceId: externalResourceId,
        externalUpdatedAt,
      },
    });

    if (error && error.code !== "23505") {
      return NextResponse.json(
        { ok: false, error: "persistence_failed" },
        { status: 500 }
      );
    }

    return NextResponse.json(
      {
        ok: true,
        accepted: true,
        status: error?.code === "23505" ? "duplicate" : processingStatus,
      },
      { status: 202 }
    );
  } catch {
    return NextResponse.json(
      { ok: false, error: "server_unavailable" },
      { status: 503 }
    );
  }
}
