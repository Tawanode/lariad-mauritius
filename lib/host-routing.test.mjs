import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  evaluateHostAccess,
  isSameOriginAllowed,
  normalizeHostname,
} from "./host-routing.ts";

const PUB = "example.pf";
const ADM = "admin.example.pf";

describe("Public vs Admin Hostname Separation", () => {
  it("normalizes host headers stripping ports and case", () => {
    assert.equal(normalizeHostname("Admin.Example.PF:443"), "admin.example.pf");
    assert.equal(normalizeHostname("localhost:8787"), "localhost");
  });

  it("allows single-host pass-through in local dev mode", () => {
    assert.deepEqual(
      evaluateHostAccess({
        requestHostname: "localhost",
        pathname: "/admin/reservations",
        publicHost: null,
        adminHost: null,
      }),
      { action: "allow" }
    );
  });

  it("rejects /admin and /api/admin/* on the public hostname with 404", () => {
    for (const p of ["/admin", "/admin/login", "/admin/reservations", "/api/admin/reservations/export"]) {
      assert.deepEqual(
        evaluateHostAccess({
          requestHostname: PUB,
          pathname: p,
          publicHost: PUB,
          adminHost: ADM,
        }),
        { action: "reject_404" }
      );
    }
  });

  it("allows public pages and machine webhook/cron endpoints on the public hostname", () => {
    for (const p of ["/", "/booking", "/rooms", "/api/webhooks/smoobu/secret-token", "/api/cron/smoobu-sync", "/api/health"]) {
      assert.deepEqual(
        evaluateHostAccess({
          requestHostname: PUB,
          pathname: p,
          publicHost: PUB,
          adminHost: ADM,
        }),
        { action: "allow" }
      );
    }
  });

  it("redirects www subdomain to main domain with 301 and rejects /admin", () => {
    assert.deepEqual(
      evaluateHostAccess({
        requestHostname: "www.example.pf",
        pathname: "/",
        publicHost: PUB,
        adminHost: ADM,
      }),
      { action: "redirect_public", pathname: "/", status: 301 }
    );
    assert.deepEqual(
      evaluateHostAccess({
        requestHostname: "www.example.pf",
        pathname: "/admin",
        publicHost: PUB,
        adminHost: ADM,
      }),
      { action: "reject_404" }
    );
  });

  it("redirects admin hostname root to /admin and public paths to main domain", () => {
    assert.deepEqual(
      evaluateHostAccess({
        requestHostname: ADM,
        pathname: "/",
        publicHost: PUB,
        adminHost: ADM,
      }),
      { action: "redirect", location: "/admin", status: 307 }
    );
    assert.deepEqual(
      evaluateHostAccess({
        requestHostname: ADM,
        pathname: "/rooms",
        publicHost: PUB,
        adminHost: ADM,
      }),
      { action: "redirect_public", pathname: "/rooms", status: 308 }
    );
  });

  it("allows /admin/* and /api/admin/* on admin hostname and rejects webhooks there", () => {
    assert.deepEqual(
      evaluateHostAccess({
        requestHostname: ADM,
        pathname: "/admin/reservations",
        publicHost: PUB,
        adminHost: ADM,
      }),
      { action: "allow" }
    );
    assert.deepEqual(
      evaluateHostAccess({
        requestHostname: ADM,
        pathname: "/api/webhooks/smoobu/token",
        publicHost: PUB,
        adminHost: ADM,
      }),
      { action: "reject_404" }
    );
  });

  it("rejects admin routes on unrecognized alternate hostnames", () => {
    assert.deepEqual(
      evaluateHostAccess({
        requestHostname: "evil-alias.workers.dev",
        pathname: "/admin",
        publicHost: PUB,
        adminHost: ADM,
      }),
      { action: "reject_404" }
    );
  });

  it("enforces same-origin on mutating admin API requests", () => {
    assert.equal(isSameOriginAllowed("https://admin.example.pf", "admin.example.pf"), true);
    assert.equal(isSameOriginAllowed("https://evil.example.com", "admin.example.pf"), false);
    assert.equal(isSameOriginAllowed(null, "admin.example.pf"), true);
  });
});
