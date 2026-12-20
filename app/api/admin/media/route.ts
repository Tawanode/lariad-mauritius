import { NextResponse } from "next/server";
import { getAdminSession } from "@/lib/auth/session";
import { listAdminMediaAssets } from "@/lib/admin/repositories";

const PRIVATE_HEADERS = {
  "Cache-Control": "no-store, private",
  "X-Robots-Tag": "noindex, nofollow",
};

export async function GET() {
  const sr = await getAdminSession();
  if (sr.status !== "authenticated") {
    return NextResponse.json(
      { ok: false, error: "unauthorized" },
      { status: 401, headers: PRIVATE_HEADERS }
    );
  }

  const assets = await listAdminMediaAssets(sr.session);
  return NextResponse.json({ ok: true, assets }, { headers: PRIVATE_HEADERS });
}
