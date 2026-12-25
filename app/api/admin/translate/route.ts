import { NextResponse } from "next/server";
import { z } from "zod";
import { requireAdminSession } from "@/lib/auth/session";

/**
 * Optional Cloudflare Workers AI fallback (`@cf/meta/m2m100-1.2b`) for
 * unsupported browsers inside the authenticated Admin Dashboard.
 *
 * Cost-safety policy:
 * - DISABLED by default (`ENABLE_CLOUDFLARE_AI_TRANSLATION !== "true"`).
 *   Zero additional Cloudflare AI spend is guaranteed unless explicitly opted in.
 * - Strictly authenticated via `requireAdminSession`.
 * - Enforces conservative per-request character cap (1,500 chars) and
 *   per-admin hourly request budget (20 requests/hour per isolate).
 */
const MAX_CHARS_PER_REQUEST = 1500;
const MAX_REQUESTS_PER_HOUR = 20;

const hourlyUsage = new Map<string, { count: number; resetAt: number }>();

const requestSchema = z.object({
  text: z.string().trim().min(1).max(MAX_CHARS_PER_REQUEST),
  sourceLocale: z.enum(["en", "fr"]),
  targetLocale: z.enum(["en", "fr"]),
});

interface CloudflareAiBinding {
  run: (
    model: string,
    input: { text: string; source_lang: string; target_lang: string }
  ) => Promise<{ translated_text?: string }>;
}

function consumeRateLimit(userId: string): boolean {
  const now = Date.now();
  const entry = hourlyUsage.get(userId);
  if (!entry || now >= entry.resetAt) {
    hourlyUsage.set(userId, { count: 1, resetAt: now + 60 * 60 * 1000 });
    return true;
  }
  if (entry.count >= MAX_REQUESTS_PER_HOUR) {
    return false;
  }
  entry.count += 1;
  return true;
}

export async function POST(request: Request) {
  const session = await requireAdminSession({ module: "pages" });

  // Strict zero-cost opt-in gate: disabled unless explicitly enabled by owner
  if (process.env.ENABLE_CLOUDFLARE_AI_TRANSLATION !== "true") {
    return NextResponse.json(
      {
        error:
          "Optional Cloudflare Workers AI fallback is disabled to preserve zero additional cost. Use Chrome 138+ local translation or manual editing.",
      },
      { status: 503 }
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON payload." }, { status: 400 });
  }

  const parsed = requestSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      {
        error:
          parsed.error.issues[0]?.message ??
          `Text must be between 1 and ${MAX_CHARS_PER_REQUEST} characters.`,
      },
      { status: 400 }
    );
  }

  const { text, sourceLocale, targetLocale } = parsed.data;
  if (sourceLocale === targetLocale) {
    return NextResponse.json({ translatedText: text });
  }

  if (!consumeRateLimit(session.userId)) {
    return NextResponse.json(
      {
        error: `Hourly translation quota (${MAX_REQUESTS_PER_HOUR}/hour) reached. Please edit manually or retry later.`,
      },
      { status: 429 }
    );
  }

  try {
    const { getCloudflareContext } = await import("@opennextjs/cloudflare");
    const ctx = await getCloudflareContext({ async: true });
    const env = (ctx?.env ?? {}) as Record<string, unknown>;
    const ai = env.AI as CloudflareAiBinding | undefined;

    if (!ai || typeof ai.run !== "function") {
      return NextResponse.json(
        {
          error:
            "Cloudflare AI binding (`env.AI`) is not configured in wrangler.jsonc.",
        },
        { status: 503 }
      );
    }

    const result = await ai.run("@cf/meta/m2m100-1.2b", {
      text,
      source_lang: sourceLocale,
      target_lang: targetLocale,
    });

    if (!result || typeof result.translated_text !== "string") {
      return NextResponse.json(
        { error: "Translation model returned an empty response." },
        { status: 502 }
      );
    }

    return NextResponse.json({
      translatedText: result.translated_text,
      model: "@cf/meta/m2m100-1.2b",
    });
  } catch (err) {
    return NextResponse.json(
      {
        error:
          err instanceof Error
            ? err.message
            : "Cloudflare Workers AI translation failed.",
      },
      { status: 502 }
    );
  }
}
