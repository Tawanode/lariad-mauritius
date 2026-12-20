import { NextResponse } from "next/server";
import {
  getAppEnv,
  getCronSecret,
  isSmoobuConfigured,
  isSupabaseConfigured,
  isSupabaseSecretConfigured,
} from "@/lib/env";
import { getSmoobuCredentials } from "@/lib/integrations/smoobu/config";

export async function GET() {
  const creds = getSmoobuCredentials();
  return NextResponse.json(
    {
      ok: true,
      service: "lescale-vanille-tahiti",
      phase: "phase-6b1-local-readiness",
      environment: getAppEnv(),
      runtime: "cloudflare-workers-compatible",
      supabaseConfigured: isSupabaseConfigured(),
      supabaseSecretConfigured: isSupabaseSecretConfigured(),
      smoobuConfigured: isSmoobuConfigured(),
      webhookConfigured: Boolean(creds?.webhookSecret),
      cronConfigured: Boolean(getCronSecret()),
      timestamp: new Date().toISOString(),
    },
    {
      status: 200,
      headers: {
        "Cache-Control": "no-store, private",
        "X-Robots-Tag": "noindex, nofollow",
      },
    }
  );
}
