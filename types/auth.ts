export const ADMIN_ROLES = [
  "super_admin",
  "property_manager",
  "content_editor",
  "operations_viewer",
] as const;

export type AdminRole = (typeof ADMIN_ROLES)[number];

export type AdminModule =
  | "dashboard"
  | "properties"
  | "rooms"
  | "units"
  | "reservations"
  | "calendar"
  | "pages"
  | "media"
  | "amenities"
  | "experiences"
  | "gallery"
  | "reviews"
  | "faqs"
  | "enquiries"
  | "seo"
  | "navigation"
  | "integrations"
  | "users"
  | "settings"
  | "activity_logs";

export interface AdminUserProfile {
  id: string;
  email: string;
  fullName: string | null;
  role: AdminRole;
  isActive: boolean;
  canPublish: boolean;
  lastLoginAt: string | null;
}

export interface AdminSession {
  userId: string;
  email: string;
  profile: AdminUserProfile;
  assignedPropertyIds: string[];
}
