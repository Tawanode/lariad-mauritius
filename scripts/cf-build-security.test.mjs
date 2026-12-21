import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { describe, it } from "node:test";
import {
  collectSensitiveValues,
  sanitizeNextEnvContent,
  scanDirsForLeaks,
} from "./cf-build-security.mjs";

const FAKE_SUPABASE_SECRET = "sb_secret_synthetic_test_value_123456";
const FAKE_SMOOBU_SECRET = "smoobu_synthetic_secret_abcdef7890";
const FAKE_CRON_SECRET = "cron_synthetic_secret_xyz987654321";

describe("Cloudflare build secret sanitization and fail-closed guard", () => {
  it("strips privileged credentials for both production and staging while preserving public keys", () => {
    const raw = [
      `export const production = ${JSON.stringify({
        NEXT_PUBLIC_SITE_URL: "http://127.0.0.1:8787",
        NEXT_PUBLIC_SUPABASE_URL: "https://example.supabase.co",
        NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: "sb_publishable_fake_ok",
        SUPABASE_SECRET_KEY: FAKE_SUPABASE_SECRET,
        SMOOBU_API_SECRET: FAKE_SMOOBU_SECRET,
        CRON_SECRET: FAKE_CRON_SECRET,
      })};`,
      `export const development = ${JSON.stringify({
        NEXT_PUBLIC_SUPABASE_URL: "https://example.supabase.co",
        SUPABASE_SECRET_KEY: FAKE_SUPABASE_SECRET,
      })};`,
      `export const test = {};`,
    ].join("\n");

    const prod = sanitizeNextEnvContent(raw, {
      appEnv: "production",
      siteOrigin: "https://lescalevanille.com",
      adminOrigin: "https://admin.lescalevanille.com",
    });

    assert.equal(prod.includes(FAKE_SUPABASE_SECRET), false);
    assert.equal(prod.includes(FAKE_SMOOBU_SECRET), false);
    assert.equal(prod.includes(FAKE_CRON_SECRET), false);
    assert.equal(prod.includes("https://example.supabase.co"), true);
    assert.equal(prod.includes("sb_publishable_fake_ok"), true);
    assert.equal(prod.includes('"APP_ENV":"production"'), true);
    assert.equal(
      prod.includes('"NEXT_PUBLIC_SITE_URL":"https://lescalevanille.com"'),
      true
    );
    assert.equal(
      prod.includes('"NEXT_PUBLIC_ADMIN_URL":"https://admin.lescalevanille.com"'),
      true
    );

    const staging = sanitizeNextEnvContent(raw, {
      appEnv: "staging",
      siteOrigin: "https://staging.example.workers.dev",
      adminOrigin: "https://staging.example.workers.dev",
    });
    assert.equal(staging.includes(FAKE_SUPABASE_SECRET), false);
    assert.equal(staging.includes('"APP_ENV":"staging"'), true);
    assert.equal(
      staging.includes('"NEXT_PUBLIC_SITE_URL":"https://staging.example.workers.dev"'),
      true
    );
  });

  it("detects embedded synthetic secrets without exposing secret values", () => {
    const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "cf-sec-test-"));
    try {
      const envFile = path.join(tmp, ".env.local");
      fs.writeFileSync(
        envFile,
        `SUPABASE_SECRET_KEY=${FAKE_SUPABASE_SECRET}\nNEXT_PUBLIC_SUPABASE_URL=https://example.supabase.co\n`
      );
      const artifactDir = path.join(tmp, "artifacts");
      fs.mkdirSync(artifactDir);
      const leakyFile = path.join(artifactDir, "next-env.mjs");
      fs.writeFileSync(
        leakyFile,
        `export const production = {"SUPABASE_SECRET_KEY":"${FAKE_SUPABASE_SECRET}"};`
      );

      const secrets = collectSensitiveValues({
        envFiles: [envFile],
        processEnv: { CRON_SECRET: FAKE_CRON_SECRET },
      });
      const result = scanDirsForLeaks([artifactDir], secrets);

      assert.equal(result.leaks.length, 1);
      assert.equal(result.leaks[0].key, "SUPABASE_SECRET_KEY");
      assert.equal(
        JSON.stringify(result).includes(FAKE_SUPABASE_SECRET),
        false
      );

      // Clean artifact passes
      fs.writeFileSync(
        leakyFile,
        `export const production = {"NEXT_PUBLIC_SUPABASE_URL":"https://example.supabase.co"};`
      );
      const cleanResult = scanDirsForLeaks([artifactDir], secrets);
      assert.equal(cleanResult.leaks.length, 0);
    } finally {
      fs.rmSync(tmp, { recursive: true, force: true });
    }
  });
});
