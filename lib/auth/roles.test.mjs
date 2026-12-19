import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  canAccessModule,
  canAccessProperty,
  canAssignRole,
  canCreateProperty,
  canDeleteProperty,
  canEditPropertyDraft,
  canManageAdmins,
  canManageIntegrations,
  canManageUnits,
  canMutateContent,
  canPublishContent,
  canViewGuestPII,
  isValidAdminRole,
  sanitizeAdminNextPath,
  sanitizeAuditMetadata,
} from "./roles.ts";

describe("Admin RBAC & Security Helpers", () => {
  it("recognizes only the 4 defined admin roles", () => {
    assert.equal(isValidAdminRole("super_admin"), true);
    assert.equal(isValidAdminRole("property_manager"), true);
    assert.equal(isValidAdminRole("content_editor"), true);
    assert.equal(isValidAdminRole("operations_viewer"), true);
    assert.equal(isValidAdminRole("owner"), false);
    assert.equal(isValidAdminRole("anon"), false);
  });

  it("blocks content_editor from guest PII, reservations, enquiries, users, and integrations", () => {
    assert.equal(canViewGuestPII("content_editor"), false);
    assert.equal(canAccessModule("content_editor", "reservations"), false);
    assert.equal(canAccessModule("content_editor", "enquiries"), false);
    assert.equal(canAccessModule("content_editor", "users"), false);
    assert.equal(canAccessModule("content_editor", "integrations"), false);
    assert.equal(canAccessModule("content_editor", "pages"), true);
    assert.equal(canAccessModule("content_editor", "media"), true);
  });

  it("restricts publishing for content_editor unless explicitly permitted", () => {
    assert.equal(
      canPublishContent({ role: "content_editor", isActive: true, canPublish: false }),
      false
    );
    assert.equal(
      canPublishContent({ role: "content_editor", isActive: true, canPublish: true }),
      true
    );
    assert.equal(
      canPublishContent({ role: "property_manager", isActive: true, canPublish: false }),
      true
    );
    assert.equal(
      canPublishContent({ role: "super_admin", isActive: false, canPublish: true }),
      false
    );
  });

  it("keeps operations_viewer strictly read-only on operational modules", () => {
    assert.equal(canViewGuestPII("operations_viewer"), true);
    assert.equal(canMutateContent("operations_viewer"), false);
    assert.equal(canAccessModule("operations_viewer", "pages"), false);
    assert.equal(canAccessModule("operations_viewer", "integrations"), false);
    assert.equal(canAccessModule("operations_viewer", "reservations"), true);
  });

  it("restricts integrations and user management to super_admin", () => {
    assert.equal(canManageIntegrations("super_admin"), true);
    assert.equal(canManageIntegrations("property_manager"), false);
    assert.equal(canManageAdmins("super_admin"), true);
    assert.equal(canManageAdmins("property_manager"), false);
  });

  it("prevents self role escalation and non-super role changes", () => {
    assert.equal(
      canAssignRole({ id: "u1", role: "super_admin", isActive: true }, "u1"),
      false
    );
    assert.equal(
      canAssignRole({ id: "u1", role: "super_admin", isActive: true }, "u2"),
      true
    );
    assert.equal(
      canAssignRole({ id: "u1", role: "property_manager", isActive: true }, "u2"),
      false
    );
    assert.equal(
      canAssignRole({ id: "u1", role: "super_admin", isActive: false }, "u2"),
      false
    );
  });

  it("enforces property scoping and deactivated account denial", () => {
    assert.equal(canAccessProperty("super_admin", [], "prop-b", true), true);
    assert.equal(canAccessProperty("property_manager", ["prop-a"], "prop-a", true), true);
    assert.equal(canAccessProperty("property_manager", ["prop-a"], "prop-b", true), false);
    assert.equal(canAccessProperty("super_admin", ["prop-a"], "prop-a", false), false);
  });

  it("redacts secrets, tokens, and guest PII from audit metadata", () => {
    const cleaned = sanitizeAuditMetadata({
      action: "sync",
      apiKey: "secret-123",
      smoobu_api_secret: "xyz",
      guestEmail: "guest@example.com",
      nested: {
        authorization: "Bearer abc",
        version: 2,
      },
    });
    assert.equal(cleaned.action, "sync");
    assert.equal(cleaned.apiKey, "[REDACTED]");
    assert.equal(cleaned.smoobu_api_secret, "[REDACTED]");
    assert.equal(cleaned.guestEmail, "[REDACTED]");
    assert.equal(cleaned.nested.authorization, "[REDACTED]");
    assert.equal(cleaned.nested.version, 2);
  });

  it("blocks open redirects in admin login next parameter", () => {
    assert.equal(sanitizeAdminNextPath("/admin/properties"), "/admin/properties");
    assert.equal(sanitizeAdminNextPath("https://evil.com"), "/admin");
    assert.equal(sanitizeAdminNextPath("//evil.com/admin"), "/admin");
    assert.equal(sanitizeAdminNextPath("/rooms"), "/admin");
    assert.equal(sanitizeAdminNextPath(undefined), "/admin");
  });

  it("enforces Phase 3A property, unit, and draft helpers", () => {
    assert.equal(canAccessModule("super_admin", "units"), true);
    assert.equal(canAccessModule("property_manager", "units"), true);
    assert.equal(canAccessModule("operations_viewer", "units"), true);
    assert.equal(canAccessModule("content_editor", "units"), false);
    assert.equal(canAccessModule("content_editor", "properties"), true);
    assert.equal(canAccessModule("content_editor", "rooms"), true);

    assert.equal(canCreateProperty("super_admin"), true);
    assert.equal(canCreateProperty("property_manager"), false);
    assert.equal(canDeleteProperty("super_admin"), true);
    assert.equal(canDeleteProperty("property_manager"), false);
    assert.equal(canManageUnits("super_admin"), true);
    assert.equal(canManageUnits("property_manager"), true);
    assert.equal(canManageUnits("operations_viewer"), false);
    assert.equal(canManageUnits("content_editor"), false);
    assert.equal(canEditPropertyDraft("content_editor"), true);
    assert.equal(canEditPropertyDraft("operations_viewer"), false);
  });
});
