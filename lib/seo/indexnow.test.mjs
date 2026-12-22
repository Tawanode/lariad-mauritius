import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { describe, it } from "node:test";

const indexNowSrc = fs.readFileSync(
  path.join(process.cwd(), "lib/seo/indexnow.ts"),
  "utf8"
);

describe("IndexNow Integration Static & Contract Checks", () => {
  it("uses the official IndexNow endpoint and strictly blocks private/booking/admin/API routes", () => {
    assert.match(indexNowSrc, /https:\/\/api\.indexnow\.org\/indexnow/);
    for (const blocked of [
      "/admin",
      "/api",
      "/booking",
      "/fr/booking",
      "/preview",
      "/staging",
      "/draft",
    ]) {
      assert.ok(
        indexNowSrc.includes(`"${blocked}"`),
        `BLOCKED_PATH_PREFIXES must include ${blocked}`
      );
    }
  });

  it("enforces key validation, deduplication, batching, bounded retries, ctx.waitUntil, and non-blocking error handling", () => {
    assert.match(indexNowSrc, /INDEXNOW_KEY_PATTERN/);
    assert.match(indexNowSrc, /INDEXNOW_MAX_BATCH_SIZE\s*=\s*10000/);
    assert.match(indexNowSrc, /isRetryableStatus/);
    assert.match(indexNowSrc, /AbortController/);
    assert.match(indexNowSrc, /notifyIndexNowPaths/);
    assert.match(indexNowSrc, /waitUntil/);
  });

  it("wires IndexNow notifications into CMS page, property, and room lifecycle actions", () => {
    const files = [
      "app/(admin)/admin/pages/actions.ts",
      "app/(admin)/admin/properties/actions.ts",
      "app/(admin)/admin/rooms/actions.ts",
    ];
    for (const rel of files) {
      const src = fs.readFileSync(path.join(process.cwd(), rel), "utf8");
      assert.match(
        src,
        /notifyIndexNowPaths/,
        `${rel} must call notifyIndexNowPaths after cache invalidation`
      );
    }
  });

  it("never logs raw API keys or reservation PII inside indexnow.ts", () => {
    assert.doesNotMatch(indexNowSrc, /console\.log\([^)]*config\.key/);
    assert.doesNotMatch(indexNowSrc, /guest_email|guest_phone|reservation/i);
  });
});
