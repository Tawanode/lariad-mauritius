import { NextResponse } from "next/server";
import {
  getAppEnv,
  getCronSecret,
  isSmoobuConfigured,
  isSupabaseConfigured,
} from "@/lib/env";
import { getSmoobuCredentials } from "@/lib/integrations/smoobu/config";

export async function GET() {
  const creds = getSmoobuCredentials();
  return NextResponse.json(
    {
      ok: true,
      service: "lescale-vanille-tahiti",
      phase: "phase-6a-production-ready",
      environment: getAppEnv(),
      runtime: "cloudflare-workers-compatible",
      supabaseConfigured: isSupabaseConfigured(),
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
