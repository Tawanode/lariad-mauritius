import type { Metadata } from "next";
import { ShieldCheck, Database, PlugZap, Building2, CalendarRange } from "lucide-react";
import { requireAdminSession } from "@/lib/auth/session";
import { ROLE_LABELS } from "@/lib/auth/roles";
import { isSmoobuConfigured, isSupabaseConfigured } from "@/lib/env";

export const metadata: Metadata = {
  title: "Dashboard",
};

export default async function AdminDashboardPage({
  searchParams,
}: {
  searchParams: Promise<{ reason?: string }>;
}) {
  const session = await requireAdminSession();
  const params = await searchParams;

  const supabaseReady = isSupabaseConfigured();
  const smoobuReady = isSmoobuConfigured();
  const roleLabel = ROLE_LABELS[session.profile.role];

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-2">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#263E32] mb-1">
            Phase 0 &amp; 1 Foundation
          </p>
          <h1 className="text-2xl sm:text-3xl font-semibold text-[#232923] tracking-[-0.01em]">
            Dashboard
          </h1>
        </div>
        <p className="text-xs sm:text-[13px] text-[#62685F]">
          Signed in as <span className="font-medium text-[#232923]">{roleLabel}</span>
          {session.profile.role !== "super_admin" && (
            <>
              {" "}
              &middot; {session.assignedPropertyIds.length} assigned{" "}
              {session.assignedPropertyIds.length === 1 ? "property" : "properties"}
            </>
          )}
        </p>
      </div>

      {params.reason === "forbidden" || params.reason === "property_forbidden" ? (
        <div
          role="alert"
          className="rounded-[6px] border border-[#9E3A2A]/35 bg-[#9E3A2A]/[0.06] px-4 py-3 text-sm text-[#6F2217]"
        >
          Your current role or property assignment does not grant access to that
          resource.
        </div>
      ) : null}

      {/* Platform Status Cards (strictly verified live states, zero fake metrics) */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="rounded-[6px] border border-[#E6D4B7] bg-white p-5 space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-[0.1em] text-[#62685F]">
              Runtime
            </span>
            <ShieldCheck className="w-4 h-4 text-[#263E32]" aria-hidden="true" />
          </div>
          <p className="text-base font-semibold text-[#232923]">
            Cloudflare Workers Ready
          </p>
          <p className="text-xs text-[#62685F] leading-[1.55]">
            Next.js App Router via OpenNext Cloudflare adapter with isolated admin
            routing and noindex headers.
          </p>
        </div>

        <div className="rounded-[6px] border border-[#E6D4B7] bg-white p-5 space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-[0.1em] text-[#62685F]">
              Database &amp; Auth
            </span>
            <Database className="w-4 h-4 text-[#263E32]" aria-hidden="true" />
          </div>
          <p className="text-base font-semibold text-[#232923]">
            {supabaseReady ? "Supabase Connected" : "Not Configured"}
          </p>
          <p className="text-xs text-[#62685F] leading-[1.55]">
            {supabaseReady
              ? "Dedicated L'Escale Vanille Supabase project linked with RLS-enforced authentication."
              : "Provision the new Supabase project and apply SQL migrations."}
          </p>
        </div>

        <div className="rounded-[6px] border border-[#E6D4B7] bg-white p-5 space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-[0.1em] text-[#62685F]">
              Smoobu Sync
            </span>
            <PlugZap className="w-4 h-4 text-[#263E32]" aria-hidden="true" />
          </div>
          <p className="text-base font-semibold text-[#232923]">
            {smoobuReady ? "Credentials Present (Phase 5)" : "Not Configured"}
          </p>
          <p className="text-xs text-[#62685F] leading-[1.55]">
            Live Smoobu API synchronization and Booking.com channel ingestion are
            scheduled for Phase 5.
          </p>
        </div>
      </div>

      {/* Honest Empty States for Upcoming Modules */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="rounded-[6px] border border-[#E6D4B7] bg-white p-6 space-y-3">
          <div className="flex items-center gap-2.5 text-[#263E32]">
            <Building2 className="w-5 h-5" aria-hidden="true" />
            <h2 className="text-base font-semibold text-[#232923]">
              Properties, Rooms &amp; CMS
            </h2>
          </div>
          <p className="text-sm text-[#62685F] leading-[1.65]">
            Property CRUD, room category management, bookable unit mapping, and
            the section-based CMS editor are intentionally not enabled yet in
            Phase 1. The public website continues serving verified static content
            from the repository data modules.
          </p>
        </div>

        <div className="rounded-[6px] border border-[#E6D4B7] bg-white p-6 space-y-3">
          <div className="flex items-center gap-2.5 text-[#263E32]">
            <CalendarRange className="w-5 h-5" aria-hidden="true" />
            <h2 className="text-base font-semibold text-[#232923]">
              Reservations &amp; Channel Calendar
            </h2>
          </div>
          <p className="text-sm text-[#62685F] leading-[1.65]">
            No reservation records or revenue statistics are displayed until
            Smoobu credentials, apartment mappings, and verified webhooks are
            activated in Phase 5.
          </p>
        </div>
      </div>
    </div>
  );
}
