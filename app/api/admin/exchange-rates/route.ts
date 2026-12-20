import { NextResponse } from "next/server";
import { getAdminSession } from "@/lib/auth/session";
import { getAdminExchangeRates } from "@/lib/admin/exchange-rates";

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

  const rates = await getAdminExchangeRates();
  return NextResponse.json(
    { ok: true, rates },
    { headers: PRIVATE_HEADERS }
  );
}
