import fs from "node:fs";
import path from "node:path";
import { spawnSync } from "node:child_process";

const isStaging = process.argv.includes("--staging");
const STAGING_ORIGIN = "https://lescale-vanille-tahiti-staging.tawanjotsingh408.workers.dev";
const STAGING_ALLOWED_NEXT_ENV_KEYS = new Set([
  "APP_ENV",
  "NEXT_PUBLIC_SITE_URL",
  "NEXT_PUBLIC_ADMIN_URL",
  "NEXT_PUBLIC_SUPABASE_URL",
  "NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY",
]);

/**
 * Forces canonical public origins into the environment BEFORE `next build` /
 * `opennextjs-cloudflare build` runs so `.env.local` values like
 * `http://127.0.0.1:8787` can never be inlined into deployed JS bundles.
 */
const env = {
  ...process.env,
  NODE_ENV: "production",
  APP_ENV: isStaging ? "staging" : "production",
  NEXT_PUBLIC_SITE_URL: isStaging ? STAGING_ORIGIN : "https://lescalevanille.com",
  NEXT_PUBLIC_ADMIN_URL: isStaging ? STAGING_ORIGIN : "https://admin.lescalevanille.com",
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
 * OpenNext embeds `.env.local` into `.open-next/cloudflare/next-env.mjs`.
 * For public-only staging builds, strip all privileged server secrets so
 * staging never inherits production credentials from a developer machine.
 */
if (isStaging) {
  const nextEnvPath = path.join(".open-next", "cloudflare", "next-env.mjs");
  if (fs.existsSync(nextEnvPath)) {
    const raw = fs.readFileSync(nextEnvPath, "utf8");
    const sanitizeExport = (content, exportName) =>
      content.replace(
        new RegExp(`export const ${exportName} = (\\{[\\s\\S]*?\\});`),
        (_, objText) => {
          const parsed = JSON.parse(objText);
          const filtered = {};
          for (const [key, value] of Object.entries(parsed)) {
            if (STAGING_ALLOWED_NEXT_ENV_KEYS.has(key)) {
              filtered[key] = value;
            }
          }
          if (exportName === "production") {
            filtered.APP_ENV = "staging";
            filtered.NEXT_PUBLIC_SITE_URL = STAGING_ORIGIN;
            filtered.NEXT_PUBLIC_ADMIN_URL = STAGING_ORIGIN;
          }
          return `export const ${exportName} = ${JSON.stringify(filtered)};`;
        }
      );

    let sanitized = sanitizeExport(raw, "production");
    sanitized = sanitizeExport(sanitized, "development");
    fs.writeFileSync(nextEnvPath, sanitized, "utf8");
    console.log("Sanitized .open-next/cloudflare/next-env.mjs for public-only staging.");
  }
}

process.exit(0);
