import { describe, it } from "node:test";
import assert from "node:assert/strict";
import esbuild from "esbuild";
import { shouldApplyExternalUpdate } from "./reservation-normalizer.ts";
import {
  ADMIN_DICTIONARIES,
  formatLocalizedDate,
  formatXpfCurrency,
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

describe("Phase 6A Hardening: Reinstatement, Retry-After, Staging Env & i18n", () => {
  it("allows legitimate reinstatement of a cancelled reservation when incoming timestamp is strictly newer", () => {
    const reinstated = shouldApplyExternalUpdate(
      { status: "cancelled", externalUpdatedAt: "2026-12-20T10:00:00.000Z" },
      { status: "confirmed", externalUpdatedAt: "2026-12-20T10:05:00.000Z" }
    );
    assert.equal(reinstated.apply, true);
  });

  it("blocks resurrection of cancelled/deleted reservations without a strictly newer timestamp", () => {
    const stale = shouldApplyExternalUpdate(
      { status: "cancelled", externalUpdatedAt: "2026-12-20T10:00:00.000Z" },
      { status: "confirmed", externalUpdatedAt: "2026-12-20T09:59:59.000Z" }
    );
    assert.equal(stale.apply, false);

    const equal = shouldApplyExternalUpdate(
      { status: "deleted", externalUpdatedAt: "2026-12-20T10:00:00.000Z" },
      { status: "modified", externalUpdatedAt: "2026-12-20T10:00:00.000Z" }
    );
    assert.equal(equal.apply, false);

    const missingTs = shouldApplyExternalUpdate(
      { status: "cancelled", externalUpdatedAt: "2026-12-20T10:00:00.000Z" },
      { status: "confirmed", externalUpdatedAt: null }
    );
    assert.equal(missingTs.apply, false);
  });

  it("honors HTTP 429 Retry-After header safely and retries with fresh nonces", async () => {
    const { SmoobuClient } = await bundleModule("lib/integrations/smoobu/client.ts");
    const nonces = [];
    let callCount = 0;

    const client = new SmoobuClient({
      credentials: {
        apiKey: "test-key",
        apiSecret: "test-secret",
        webhookSecret: null,
      },
      baseBackoffMs: 1,
      maxRetries: 2,
      fetchFn: async (_url, init) => {
        callCount += 1;
        nonces.push(init.headers["X-Nonce"]);
        if (callCount === 1) {
          return new Response(JSON.stringify({ error: "rate limited" }), {
            status: 429,
            headers: { "Retry-After": "0" },
          });
        }
        return new Response(
          JSON.stringify({
            id: 42,
            firstName: "Test",
            lastName: "Owner",
          }),
          { status: 200, headers: { "Content-Type": "application/json" } }
        );
      },
    });

    const profile = await client.testConnection();
    assert.equal(callCount, 2);
    assert.equal(profile.externalAccountId, "42");
    assert.notEqual(nonces[0], nonces[1], "Retry must use a fresh unique nonce");
  });

  it("detects staging vs production APP_ENV accurately", async () => {
    const { getAppEnv, isStagingEnv } = await bundleModule("lib/env.ts");
    const original = process.env.APP_ENV;
    try {
      process.env.APP_ENV = "staging";
      assert.equal(getAppEnv(), "staging");
      assert.equal(isStagingEnv(), true);

      process.env.APP_ENV = "production";
      assert.equal(getAppEnv(), "production");
      assert.equal(isStagingEnv(), false);
    } finally {
      if (original === undefined) delete process.env.APP_ENV;
      else process.env.APP_ENV = original;
    }
  });

  it("maintains full en/fr admin dictionary key parity and XPF/Tahiti formatting", () => {
    const enKeys = collectLeafKeys(ADMIN_DICTIONARIES.en);
    const frKeys = collectLeafKeys(ADMIN_DICTIONARIES.fr);
    assert.deepEqual(frKeys, enKeys);

    assert.equal(formatXpfCurrency(null, "fr"), "—");
    const formatted = formatXpfCurrency(45000.4, "en");
    assert.match(formatted, /45.*000/);
    assert.match(formatted, /XPF|CFP/i);

    // 2026-12-20T05:00:00Z is 19 Dec 2026 in Pacific/Tahiti
    const dateStr = formatLocalizedDate("2026-12-20T05:00:00Z", "en", "Pacific/Tahiti");
    assert.match(dateStr, /19/);
    assert.match(dateStr, /2026/);
  });
});
