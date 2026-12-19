import { NextResponse } from "next/server";
import { isSmoobuConfigured, isSupabaseConfigured } from "@/lib/env";

export async function GET() {
  return NextResponse.json(
    {
      ok: true,
      service: "lescale-vanille-tahiti",
      phase: "phase-0-1-foundation",
      runtime: "cloudflare-workers-compatible",
      supabaseConfigured: isSupabaseConfigured(),
      smoobuConfigured: isSmoobuConfigured(),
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
