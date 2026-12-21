import fs from "node:fs";
import path from "node:path";

export const ALLOWED_NEXT_ENV_KEYS = new Set([
  "APP_ENV",
  "NEXT_PUBLIC_SITE_URL",
  "NEXT_PUBLIC_ADMIN_URL",
  "NEXT_PUBLIC_SUPABASE_URL",
  "NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY",
]);

export const SENSITIVE_ENV_NAMES = [
  "SUPABASE_SECRET_KEY",
  "SUPABASE_SERVICE_ROLE_KEY",
  "SMOOBU_API_KEY",
  "SMOOBU_API_SECRET",
  "SMOOBU_WEBHOOK_SECRET",
  "CRON_SECRET",
  "PREVIEW_SECRET",
];

export const DEFAULT_ENV_FILES = [
  ".env",
  ".env.local",
  ".env.production",
  ".env.production.local",
  ".dev.vars",
];

/**
 * Strips all non-allowlisted keys from `.open-next/cloudflare/next-env.mjs`
 * exports while preserving public NEXT_PUBLIC_* keys and setting explicit
 * target origin/environment values.
 */
export function sanitizeNextEnvContent(
  raw,
  { appEnv, siteOrigin, adminOrigin }
) {
  const sanitizeExport = (content, exportName) =>
    content.replace(
      new RegExp(`export const ${exportName} = (\\{[\\s\\S]*?\\});`),
      (_, objText) => {
        const parsed = JSON.parse(objText);
        const filtered = {};
        for (const [key, value] of Object.entries(parsed)) {
          if (ALLOWED_NEXT_ENV_KEYS.has(key)) {
            filtered[key] = value;
          }
        }
        if (exportName === "production") {
          filtered.APP_ENV = appEnv;
          filtered.NEXT_PUBLIC_SITE_URL = siteOrigin;
          filtered.NEXT_PUBLIC_ADMIN_URL = adminOrigin;
        }
        return `export const ${exportName} = ${JSON.stringify(filtered)};`;
      }
    );

  let output = sanitizeExport(raw, "production");
  output = sanitizeExport(output, "development");
  return output;
}

/**
 * Collects sensitive credential values from env files and process.env
 * for fail-closed artifact scanning. Never returns or logs values in errors.
 */
export function collectSensitiveValues({
  envFiles = DEFAULT_ENV_FILES,
  processEnv = process.env,
  minLength = 8,
} = {}) {
  const seen = new Set();
  const secrets = [];

  const add = (name, rawValue) => {
    if (!rawValue) return;
    const value = String(rawValue).trim().replace(/^['"]|['"]$/g, "");
    if (value.length < minLength) return;
    const dedupeKey = `${name}:${value}`;
    if (seen.has(dedupeKey)) return;
    seen.add(dedupeKey);
    secrets.push({ name, value });
  };

  for (const name of SENSITIVE_ENV_NAMES) {
    add(name, processEnv[name]);
  }

  for (const envFile of envFiles) {
    if (!fs.existsSync(envFile)) continue;
    for (const line of fs.readFileSync(envFile, "utf8").split(/\r?\n/)) {
      const m = line.match(/^\s*([A-Za-z_][A-Za-z0-9_]*)=(.*)\s*$/);
      if (!m || !SENSITIVE_ENV_NAMES.includes(m[1])) continue;
      add(m[1], m[2]);
    }
  }

  return secrets;
}

/**
 * Scans generated artifact directories for embedded sensitive credential values.
 * Returns file paths and env key names only — never secret values.
 */
export function scanDirsForLeaks(dirs, secrets) {
  const scanTargets = [];
  const collectFiles = (dir) => {
    if (!fs.existsSync(dir)) return;
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      const full = path.join(dir, entry.name);
      if (entry.isDirectory()) collectFiles(full);
      else if (/\.(js|mjs|cjs|json|css|html|txt)$/i.test(entry.name)) {
        scanTargets.push(full);
      }
    }
  };

  for (const dir of dirs) collectFiles(dir);

  const leaks = [];
  for (const file of scanTargets) {
    const content = fs.readFileSync(file, "utf8");
    for (const secret of secrets) {
      if (content.includes(secret.value)) {
        leaks.push({ file, key: secret.name });
      }
    }
  }

  return { scannedCount: scanTargets.length, leaks };
}
