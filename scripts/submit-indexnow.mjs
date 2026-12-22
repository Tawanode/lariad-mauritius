#!/usr/bin/env node
/**
 * One-time / manual IndexNow batch submission helper for L'Escale Vanille.
 *
 * Usage:
 *   node scripts/submit-indexnow.mjs --dry-run
 *   INDEXNOW_KEY=<your-key> node scripts/submit-indexnow.mjs --submit
 */

import fs from "node:fs";
import path from "node:path";

const SITE_ORIGIN = "https://lescalevanille.com";
const SITEMAP_URL = `${SITE_ORIGIN}/sitemap.xml`;
const INDEXNOW_ENDPOINT = "https://api.indexnow.org/indexnow";
const BLOCKED_PREFIXES = [
  "/admin",
  "/api",
  "/booking",
  "/fr/booking",
  "/preview",
  "/staging",
  "/draft",
  "/_next",
];

const shouldSubmit = process.argv.includes("--submit");
const key = (process.env.INDEXNOW_KEY ?? "").trim();

function isAllowed(urlStr) {
  try {
    const u = new URL(urlStr);
    if (u.protocol !== "https:" || u.origin !== SITE_ORIGIN) return false;
    if (u.search || u.hash) return false;
    const p = u.pathname.toLowerCase();
    return !BLOCKED_PREFIXES.some((b) => p === b || p.startsWith(`${b}/`));
  } catch {
    return false;
  }
}

const sitemapRes = await fetch(SITEMAP_URL);
if (!sitemapRes.ok) {
  console.error(`Failed to fetch ${SITEMAP_URL}: HTTP ${sitemapRes.status}`);
  process.exit(1);
}
const xml = await sitemapRes.text();
const rawUrls = [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1].trim());
const urlList = Array.from(new Set(rawUrls.filter(isAllowed)));

console.log(`Sitemap URLs discovered: ${rawUrls.length}`);
console.log(`Eligible deduplicated URLs: ${urlList.length}`);
for (const u of urlList) console.log(`  - ${u}`);

if (!shouldSubmit) {
  console.log("\nDry run complete. Re-run with INDEXNOW_KEY=<key> --submit after key file deployment.");
  process.exit(0);
}

if (!/^[A-Za-z0-9-]{8,128}$/.test(key)) {
  console.error("Missing or invalid INDEXNOW_KEY environment variable.");
  process.exit(1);
}

const keyFilePath = path.join(process.cwd(), "public", `${key}.txt`);
if (!fs.existsSync(keyFilePath)) {
  console.error(`Expected key file at ${keyFilePath} before submitting.`);
  process.exit(1);
}

const keyLocation = `${SITE_ORIGIN}/${key}.txt`;
const keyCheck = await fetch(keyLocation);
const keyCheckBody = (await keyCheck.text()).trim();
if (
  keyCheck.status !== 200 ||
  !/^text\/plain\b/i.test(keyCheck.headers.get("content-type") ?? "") ||
  keyCheckBody !== key
) {
  console.error(
    `Key file verification failed at ${keyLocation}: status=${keyCheck.status}, content-type=${keyCheck.headers.get("content-type")}`
  );
  process.exit(1);
}

const res = await fetch(INDEXNOW_ENDPOINT, {
  method: "POST",
  headers: { "Content-Type": "application/json; charset=utf-8" },
  body: JSON.stringify({
    host: "lescalevanille.com",
    key,
    keyLocation,
    urlList,
  }),
});

console.log(`IndexNow response: HTTP ${res.status}`);
if (res.status !== 200 && res.status !== 202) {
  console.error(await res.text());
  process.exit(1);
}
