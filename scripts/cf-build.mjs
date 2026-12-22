import fs from "node:fs";
import path from "node:path";
import { spawnSync } from "node:child_process";
import {
  collectSensitiveValues,
  sanitizeNextEnvContent,
  scanDirsForLeaks,
} from "./cf-build-security.mjs";

const isStaging = process.argv.includes("--staging");
const STAGING_ORIGIN =
  "https://lescale-vanille-tahiti-staging.tawanjotsingh408.workers.dev";
const appEnv = isStaging ? "staging" : "production";
const siteOrigin = isStaging ? STAGING_ORIGIN : "https://lescalevanille.com";
const adminOrigin = isStaging
  ? STAGING_ORIGIN
  : "https://admin.lescalevanille.com";

/**
 * Forces canonical public origins into the environment BEFORE `next build` /
 * `opennextjs-cloudflare build` runs so `.env.local` values like
 * `http://127.0.0.1:8787` can never be inlined into deployed JS bundles.
 */
const env = {
  ...process.env,
  NODE_ENV: "production",
  APP_ENV: appEnv,
  NEXT_PUBLIC_SITE_URL: siteOrigin,
  NEXT_PUBLIC_ADMIN_URL: adminOrigin,
  NEXT_PUBLIC_GA_MEASUREMENT_ID: isStaging
    ? ""
    : (process.env.NEXT_PUBLIC_GA_MEASUREMENT_ID || "G-Z7BFL4TVM9"),
};

const result = spawnSync("npx", ["opennextjs-cloudflare", "build"], {
  stdio: "inherit",
  env,
  shell: process.platform === "win32",
});

if (result.error) {
  console.error(result.error);
  process.exit(1);
}

if ((result.status ?? 1) !== 0) {
  process.exit(result.status ?? 1);
}

/**
 * Universal build secret protection:
 * OpenNext embeds `.env.local` into `.open-next/cloudflare/next-env.mjs`.
 * Strip ALL privileged server secrets for BOTH production and staging builds
 * so runtime credentials come exclusively from Cloudflare Worker secrets.
 */
const nextEnvPath = path.join(".open-next", "cloudflare", "next-env.mjs");
if (fs.existsSync(nextEnvPath)) {
  const raw = fs.readFileSync(nextEnvPath, "utf8");
  const sanitized = sanitizeNextEnvContent(raw, {
    appEnv,
    siteOrigin,
    adminOrigin,
  });
  fs.writeFileSync(nextEnvPath, sanitized, "utf8");
  console.log(
    `Sanitized .open-next/cloudflare/next-env.mjs for ${appEnv} build.`
  );
}

// Universal fail-closed guard: abort if any sensitive credential is embedded.
const secrets = collectSensitiveValues();
const { scannedCount, leaks } = scanDirsForLeaks(
  [
    path.join(".open-next", "assets"),
    path.join(".open-next", "cloudflare"),
    path.join(".open-next", "server-functions"),
  ],
  secrets
);

if (leaks.length > 0) {
  console.error(
    `FAIL-CLOSED (${appEnv}): Sensitive credentials detected in generated artifacts:`,
    leaks
  );
  process.exit(1);
}

console.log(
  `Fail-closed ${appEnv} secret guard passed (0 leaks across ${scannedCount} files).`
);
process.exit(0);
