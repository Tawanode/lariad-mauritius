import type { AdminModule, AdminRole, AdminUserProfile } from "../../types/auth.ts";

export const ROLE_LABELS: Record<AdminRole, string> = {
  super_admin: "Super Admin",
  property_manager: "Property Manager",
  content_editor: "Content Editor",
  operations_viewer: "Operations Viewer",
};

const MODULE_PERMISSIONS: Record<AdminRole, ReadonlyArray<AdminModule>> = {
  super_admin: [
    "dashboard",
    "properties",
    "rooms",
    "units",
    "reservations",
    "calendar",
    "pages",
    "media",
    "amenities",
    "experiences",
    "gallery",
    "reviews",
    "faqs",
    "enquiries",
    "seo",
    "navigation",
    "integrations",
    "users",
    "settings",
    "activity_logs",
  ],
  property_manager: [
    "dashboard",
    "properties",
    "rooms",
    "units",
    "reservations",
    "calendar",
    "pages",
    "media",
    "amenities",
    "experiences",
    "gallery",
    "reviews",
    "faqs",
    "enquiries",
    "seo",
    "activity_logs",
  ],
  content_editor: [
    "dashboard",
    "properties",
    "rooms",
    "pages",
    "media",
    "amenities",
    "experiences",
    "gallery",
    "reviews",
    "faqs",
    "seo",
  ],
  operations_viewer: ["dashboard", "units", "reservations", "calendar", "enquiries"],
};

export function isValidAdminRole(value: unknown): value is AdminRole {
  return (
    value === "super_admin" ||
    value === "property_manager" ||
    value === "content_editor" ||
    value === "operations_viewer"
  );
}

export function canAccessModule(role: AdminRole, mod: AdminModule): boolean {
  return MODULE_PERMISSIONS[role].includes(mod);
}

export function canViewGuestPII(role: AdminRole): boolean {
  return (
    role === "super_admin" ||
    role === "property_manager" ||
    role === "operations_viewer"
  );
}

export function canMutateContent(role: AdminRole): boolean {
  return (
    role === "super_admin" ||
    role === "property_manager" ||
    role === "content_editor"
  );
}

export function canPublishContent(profile: Pick<AdminUserProfile, "role" | "isActive" | "canPublish">): boolean {
  if (!profile.isActive) return false;
  if (profile.role === "super_admin" || profile.role === "property_manager") {
    return true;
  }
  if (profile.role === "content_editor") {
    return profile.canPublish === true;
  }
  return false;
}

export function canManageIntegrations(role: AdminRole): boolean {
  return role === "super_admin";
}

export function canManageAdmins(role: AdminRole): boolean {
  return role === "super_admin";
}

export function canCreateProperty(role: AdminRole): boolean {
  return role === "super_admin";
}

export function canDeleteProperty(role: AdminRole): boolean {
  return role === "super_admin";
}

export function canManageUnits(role: AdminRole): boolean {
  return role === "super_admin" || role === "property_manager";
}

export function canEditPropertyDraft(role: AdminRole): boolean {
  return (
    role === "super_admin" ||
    role === "property_manager" ||
    role === "content_editor"
  );
}

/**
 * Prevents privilege escalation: only an active super_admin may change roles,
 * and no administrator can change or escalate their own role.
 */
export function canAssignRole(
  actor: Pick<AdminUserProfile, "id" | "role" | "isActive">,
  targetUserId: string
): boolean {
  if (!actor.isActive) return false;
  if (actor.role !== "super_admin") return false;
  if (actor.id === targetUserId) return false;
  return true;
}

/**
 * Enforces property-scoped access for non-global roles.
 */
export function canAccessProperty(
  role: AdminRole,
  assignedPropertyIds: ReadonlyArray<string>,
  propertyId: string,
  isActive = true
): boolean {
  if (!isActive) return false;
  if (role === "super_admin") return true;
  return assignedPropertyIds.includes(propertyId);
}

const SENSITIVE_KEY_PATTERN =
  /(password|secret|token|api[-_]?key|authorization|cookie|email|phone|guest[-_]?name|raw[-_]?payload)/i;

/**
 * Strips secrets, credentials, and unnecessary guest PII before writing audit logs.
 */
export function sanitizeAuditMetadata(
  input: Record<string, unknown>
): Record<string, unknown> {
  const sanitized: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(input)) {
    if (SENSITIVE_KEY_PATTERN.test(key)) {
      sanitized[key] = "[REDACTED]";
      continue;
    }
    if (value && typeof value === "object" && !Array.isArray(value)) {
      sanitized[key] = sanitizeAuditMetadata(value as Record<string, unknown>);
    } else {
      sanitized[key] = value;
    }
  }
  return sanitized;
}

/**
 * Validates redirect targets after login/callback to prevent open redirects.
 */
export function sanitizeAdminNextPath(nextParam: string | null | undefined): string {
  if (!nextParam) return "/admin";
  if (!nextParam.startsWith("/admin")) return "/admin";
  if (nextParam.startsWith("//")) return "/admin";
  return nextParam;
}
