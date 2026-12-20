"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { UserPlus, Save, ShieldAlert } from "lucide-react";
import type { AdminRole } from "@/types/auth";
import type { AdminPropertyListItem } from "@/lib/admin/types";
import type { AdminUserRow } from "@/lib/admin/phase3b-types";
import { ROLE_LABELS } from "@/lib/auth/roles";
import {
  inviteAdminUserAction,
  updateAdminUserAction,
} from "@/app/(admin)/admin/users/actions";
import { PageHeader } from "@/components/admin/ui/PageHeader";
import { StatusBadge } from "@/components/admin/ui/StatusBadge";
import {
  FormField,
  FormSection,
  adminInputClass,
  adminPrimaryBtnClass,
  adminSecondaryBtnClass,
  adminSelectClass,
} from "@/components/admin/ui/FormPrimitives";
import { useToast } from "@/components/admin/ui/ToastProvider";

export function UsersManagerClient({
  currentUserId,
  initialUsers,
  properties,
  secretKeyConfigured,
}: {
  currentUserId: string;
  initialUsers: AdminUserRow[];
  properties: AdminPropertyListItem[];
  secretKeyConfigured: boolean;
}) {
  const router = useRouter();
  const { pushToast } = useToast();
  const [selected, setSelected] = useState<AdminUserRow | null>(null);
  const [role, setRole] = useState<AdminRole>("property_manager");
  const [isActive, setIsActive] = useState(true);
  const [canPublish, setCanPublish] = useState(false);
  const [assignedIds, setAssignedIds] = useState<string[]>([]);
  const [inviteEmail, setInviteEmail] = useState("");
  const [inviteName, setInviteName] = useState("");
  const [busy, setBusy] = useState(false);

  const openEdit = (u: AdminUserRow) => {
    setSelected(u);
    setRole(u.role);
    setIsActive(u.isActive);
    setCanPublish(u.canPublish);
    setAssignedIds(u.assignedPropertyIds);
  };

  return (
    <div className="space-y-5">
      <PageHeader
        breadcrumbs={[{ label: "Dashboard", href: "/admin" }, { label: "Users & Permissions" }]}
        title="Users & Permissions"
        subtitle="Manage administrator roles, property assignments, and publication rights. Self-escalation and last-admin lockout are blocked at the database level."
      />

      {!secretKeyConfigured && (
        <div className="flex items-start gap-2.5 rounded-[6px] border border-[#B87D3B]/40 bg-[#B87D3B]/[0.08] px-4 py-3 text-xs text-[#6B4214]">
          <ShieldAlert className="h-4 w-4 shrink-0 mt-0.5" aria-hidden="true" />
          <p>
            <strong>Configuration Blocker:</strong> <code>SUPABASE_SECRET_KEY</code> is not configured in this environment. Sending new administrator invitations requires privileged server-side Supabase Auth credentials.
          </p>
        </div>
      )}

      <div className="overflow-x-auto rounded-[6px] border border-[#E6D4B7] bg-white">
        <table className="w-full text-left border-collapse text-xs">
          <thead>
            <tr className="border-b border-[#E6D4B7] bg-[#F8F5EE]/60 text-[11px] uppercase tracking-[0.08em] text-[#62685F]">
              <th className="px-4 py-3">Administrator</th>
              <th className="px-4 py-3">Role</th>
              <th className="px-4 py-3">Property Access</th>
              <th className="px-4 py-3">Publishing</th>
              <th className="px-4 py-3">Status</th>
              <th className="px-4 py-3 text-right">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#F8F5EE]">
            {initialUsers.map((u) => (
              <tr key={u.id}>
                <td className="px-4 py-3">
                  <p className="font-semibold text-[#232923]">{u.fullName || u.email}</p>
                  <p className="text-[#62685F]">{u.email}</p>
                </td>
                <td className="px-4 py-3 font-medium text-[#232923]">{ROLE_LABELS[u.role]}</td>
                <td className="px-4 py-3 text-[#62685F]">
                  {u.role === "super_admin" ? "All properties" : `${u.assignedPropertyIds.length} assigned`}
                </td>
                <td className="px-4 py-3">{u.canPublish || u.role === "super_admin" || u.role === "property_manager" ? "Allowed" : "Draft only"}</td>
                <td className="px-4 py-3"><StatusBadge status={u.isActive ? "active" : "inactive"} /></td>
                <td className="px-4 py-3 text-right">
                  <button
                    type="button"
                    disabled={u.id === currentUserId}
                    onClick={() => openEdit(u)}
                    title={u.id === currentUserId ? "Cannot modify your own permissions" : "Edit permissions"}
                    className={adminSecondaryBtnClass}
                  >
                    {u.id === currentUserId ? "You" : "Manage"}
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {selected && (
        <FormSection title={`Edit Permissions: ${selected.fullName || selected.email}`}>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <FormField label="Role">
              <select value={role} onChange={(e) => setRole(e.target.value as AdminRole)} className={adminSelectClass}>
                <option value="super_admin">Super Admin</option>
                <option value="property_manager">Property Manager</option>
                <option value="content_editor">Content Editor</option>
                <option value="operations_viewer">Operations Viewer</option>
              </select>
            </FormField>
            <label className="inline-flex items-center gap-2 text-xs pt-6">
              <input type="checkbox" checked={isActive} onChange={(e) => setIsActive(e.target.checked)} className="accent-[#263E32]" />
              Account Active
            </label>
            {role === "content_editor" && (
              <label className="inline-flex items-center gap-2 text-xs pt-6">
                <input type="checkbox" checked={canPublish} onChange={(e) => setCanPublish(e.target.checked)} className="accent-[#263E32]" />
                Allow Publishing
              </label>
            )}
          </div>
          {role !== "super_admin" && (
            <div className="space-y-2">
              <p className="text-xs font-semibold text-[#232923]">Assigned Properties</p>
              <div className="flex flex-wrap gap-2">
                {properties.map((p) => {
                  const checked = assignedIds.includes(p.id);
                  return (
                    <label key={p.id} className="inline-flex items-center gap-2 rounded-[4px] border border-[#E6D4B7] px-3 py-1.5 text-xs">
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() =>
                          setAssignedIds((prev) =>
                            checked ? prev.filter((id) => id !== p.id) : [...prev, p.id]
                          )
                        }
                        className="accent-[#263E32]"
                      />
                      {p.name}
                    </label>
                  );
                })}
              </div>
            </div>
          )}
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setSelected(null)} className={adminSecondaryBtnClass}>Cancel</button>
            <button
              type="button"
              disabled={busy}
              onClick={async () => {
                setBusy(true);
                const r = await updateAdminUserAction(selected.id, {
                  role,
                  isActive,
                  canPublish,
                  assignedPropertyIds: assignedIds,
                });
                setBusy(false);
                if (!r.ok) pushToast({ tone: "error", title: "Failed", description: r.error });
                else {
                  pushToast({ tone: "success", title: "Permissions updated" });
                  setSelected(null);
                  router.refresh();
                }
              }}
              className={adminPrimaryBtnClass}
            >
              <Save className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Save Permissions</span>
            </button>
          </div>
        </FormSection>
      )}

      <FormSection title="Invite New Administrator" description="Requires SUPABASE_SECRET_KEY to be configured server-side.">
        <form
          onSubmit={async (e) => {
            e.preventDefault();
            setBusy(true);
            const r = await inviteAdminUserAction({
              email: inviteEmail.trim(),
              fullName: inviteName.trim(),
              role: "property_manager",
              canPublish: true,
              assignedPropertyIds: [],
            });
            setBusy(false);
            if (!r.ok) pushToast({ tone: "error", title: "Invitation blocked", description: r.error });
            else {
              setInviteEmail("");
              setInviteName("");
              pushToast({ tone: "success", title: "Invitation sent" });
              router.refresh();
            }
          }}
          className="grid grid-cols-1 sm:grid-cols-3 gap-3 items-end"
        >
          <FormField label="Full Name" htmlFor="invite-full-name" required>
            <input
              id="invite-full-name"
              name="fullName"
              required
              autoComplete="name"
              value={inviteName}
              onChange={(e) => setInviteName(e.target.value)}
              className={adminInputClass}
            />
          </FormField>
          <FormField label="Email Address" htmlFor="invite-email" required>
            <input
              id="invite-email"
              name="email"
              required
              type="email"
              autoComplete="email"
              value={inviteEmail}
              onChange={(e) => setInviteEmail(e.target.value)}
              className={adminInputClass}
            />
          </FormField>
          <button type="submit" disabled={busy || !secretKeyConfigured} className={`${adminPrimaryBtnClass} h-10`}>
            <UserPlus className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Send Invitation</span>
          </button>
        </form>
      </FormSection>
    </div>
  );
}
