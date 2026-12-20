import { describe, it } from "node:test";
import assert from "node:assert/strict";
import esbuild from "esbuild";
import {
  ADMIN_DICTIONARIES,
  ADMIN_LOCALE_COOKIE,
  parseAdminLocale,
} from "../../admin/i18n.ts";

function bundleModule(entryPoint) {
  const built = esbuild.buildSync({
    entryPoints: [entryPoint],
    bundle: true,
    format: "esm",
    platform: "node",
    write: false,
  });
  const encoded = Buffer.from(built.outputFiles[0].text, "utf8").toString("base64");
  return import(`data:text/javascript;base64,${encoded}`);
}

function collectLeafKeys(obj, prefix = "") {
  const keys = [];
  for (const [k, v] of Object.entries(obj)) {
    const full = prefix ? `${prefix}.${k}` : k;
    if (v && typeof v === "object" && !Array.isArray(v)) {
      keys.push(...collectLeafKeys(v, full));
    } else {
      keys.push(full);
    }
  }
  return keys.sort();
}

describe("Phase 6B.1 Local Integration Readiness: Localization & Deferred Rate-Limit Retry", () => {
  it("keeps full EN/FR dictionary leaf-key parity across all admin modules", () => {
    const enKeys = collectLeafKeys(ADMIN_DICTIONARIES.en);
    const frKeys = collectLeafKeys(ADMIN_DICTIONARIES.fr);
    assert.ok(enKeys.length >= 100, `Expected >= 100 localized keys, got ${enKeys.length}`);
    assert.deepEqual(frKeys, enKeys);
  });

  it("parses admin locale cookie values safely", () => {
    assert.equal(ADMIN_LOCALE_COOKIE, "lv_admin_locale");
    assert.equal(parseAdminLocale("fr"), "fr");
    assert.equal(parseAdminLocale("fr-PF"), "fr");
    assert.equal(parseAdminLocale("en"), "en");
    assert.equal(parseAdminLocale("en-GB"), "en");
    assert.equal(parseAdminLocale("de"), "en");
    assert.equal(parseAdminLocale(null), "en");
    assert.equal(parseAdminLocale(undefined), "en");
  });

  it("propagates retryAfterMs on SmoobuApiError when HTTP 429 exhausts retries", async () => {
    const { SmoobuClient } = await bundleModule("lib/integrations/smoobu/client.ts");
    let attempts = 0;

    const client = new SmoobuClient({
      credentials: {
        apiKey: "test-key",
        apiSecret: "test-secret",
        webhookSecret: null,
      },
      baseBackoffMs: 1,
      maxRetries: 1,
      fetchFn: async () => {
        attempts += 1;
        return new Response(JSON.stringify({ error: "too many requests" }), {
          status: 429,
          headers: { "Retry-After": "2" },
        });
      },
    });

    await assert.rejects(
      () => client.testConnection(),
      (err) => {
        assert.equal(err.code, "rate_limited");
        assert.equal(err.statusCode, 429);
        assert.equal(err.retryAfterMs, 2000);
        return true;
      }
    );
    assert.equal(attempts, 2);
  });
});
