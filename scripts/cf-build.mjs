import { spawnSync } from "node:child_process";

const isStaging = process.argv.includes("--staging");

/**
 * Forces canonical public origins into the environment BEFORE `next build` /
 * `opennextjs-cloudflare build` runs so `.env.local` values like
 * `http://127.0.0.1:8787` can never be inlined into deployed JS bundles.
 */
const env = {
  ...process.env,
  NODE_ENV: "production",
  APP_ENV: isStaging ? "staging" : "production",
  NEXT_PUBLIC_SITE_URL: isStaging
    ? "https://lescale-vanille-tahiti-staging.workers.dev"
    : "https://lescalevanille.com",
  NEXT_PUBLIC_ADMIN_URL: isStaging
    ? "https://lescale-vanille-tahiti-staging.workers.dev"
    : "https://admin.lescalevanille.com",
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

process.exit(result.status ?? 1);
