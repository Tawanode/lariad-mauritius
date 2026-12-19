import type { Metadata } from "next";
import Link from "next/link";
import {
  Building2,
  BedDouble,
  DoorOpen,
  Images,
  PlugZap,
  Globe,
  Plus,
  Upload,
  ExternalLink,
  CalendarRange,
  Clock,
  CheckCircle2,
  FileEdit,
} from "lucide-react";
import { requireAdminSession } from "@/lib/auth/session";
import {
  ROLE_LABELS,
  canCreateProperty,
  canManageUnits,
  canMutateContent,
} from "@/lib/auth/roles";
import { getAdminDashboardData } from "@/lib/admin/repositories";
import { PageHeader } from "@/components/admin/ui/PageHeader";
import { StatusBadge } from "@/components/admin/ui/StatusBadge";
import {
  adminPrimaryBtnClass,
  adminSecondaryBtnClass,
} from "@/components/admin/ui/FormPrimitives";

export const metadata: Metadata = {
  title: "Dashboard",
};

function formatRelativeDate(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "—";
  return date.toLocaleDateString("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

function humanizeAction(action: string): string {
  return action
    .replace(/_/g, " ")
    .replace(/\b\w/g, (char) => char.toUpperCase());
}

export default async function AdminDashboardPage({
  searchParams,
}: {
  searchParams: Promise<{ reason?: string }>;
}) {
  const session = await requireAdminSession();
  const params = await searchParams;
  const data = await getAdminDashboardData(session);
  const roleLabel = ROLE_LABELS[session.profile.role];

  const allowCreateProp = canCreateProperty(session.profile.role);
  const allowMutate = canMutateContent(session.profile.role);
  const allowRooms =
    session.profile.role === "super_admin" ||
    session.profile.role === "property_manager";
  const showUnits = canManageUnits(session.profile.role) || session.profile.role === "operations_viewer";

  return (
    <div className="space-y-6">
      <PageHeader
        title="Portfolio Dashboard"
        subtitle={`Signed in as ${roleLabel}${
          session.profile.role !== "super_admin"
            ? ` · ${session.assignedPropertyIds.length} assigned ${
                session.assignedPropertyIds.length === 1 ? "property" : "properties"
              }`
            : ""
        }`}
        actions={
          <>
            {allowCreateProp && (
              <Link href="/admin/properties/new" className={adminPrimaryBtnClass}>
                <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Add Property</span>
              </Link>
            )}
            {allowRooms && (
              <Link href="/admin/rooms/new" className={adminSecondaryBtnClass}>
                <BedDouble className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Add Accommodation</span>
              </Link>
            )}
            {allowMutate && (
              <Link href="/admin/media" className={adminSecondaryBtnClass}>
                <Upload className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Upload Media</span>
              </Link>
            )}
            <Link
              href="/"
              target="_blank"
              rel="noopener noreferrer"
              className={adminSecondaryBtnClass}
            >
              <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
              <span>View Public Site</span>
            </Link>
          </>
        }
      />

      {params.reason === "forbidden" || params.reason === "property_forbidden" ? (
        <div
          role="alert"
          className="rounded-[6px] border border-[#9E3A2A]/35 bg-[#9E3A2A]/[0.06] px-4 py-3 text-sm text-[#6F2217]"
        >
          Your current role or property assignment does not grant access to that
          resource.
        </div>
      ) : null}

      {/* Real Database Counts */}
      <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-6 gap-3 sm:gap-4">
        {[
          {
            label: "Properties",
            value: data.accessiblePropertiesCount,
            icon: Building2,
            href: "/admin/properties",
          },
          {
            label: "Published",
            value: data.publishedPropertiesCount,
            icon: CheckCircle2,
            href: "/admin/properties?status=published",
          },
          {
            label: "Drafts",
            value: data.draftPropertiesCount,
            icon: FileEdit,
            href: "/admin/properties?status=draft",
          },
          {
            label: "Accommodations",
            value: data.roomCategoriesCount,
            icon: BedDouble,
            href: "/admin/rooms",
          },
          {
            label: "Bookable Units",
            value: showUnits ? data.bookableUnitsCount : "—",
            icon: DoorOpen,
            href: showUnits ? "/admin/units" : undefined,
          },
          {
            label: "Media Assets",
            value: data.mediaAssetsCount,
            icon: Images,
            href: "/admin/media",
          },
        ].map((stat) => {
          const Icon = stat.icon;
          const card = (
            <div className="rounded-[6px] border border-[#E6D4B7] bg-white p-4 space-y-2 hover:border-[#263E32]/40 transition-colors h-full">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] font-semibold uppercase tracking-[0.08em] text-[#62685F] truncate">
                  {stat.label}
                </span>
                <Icon className="h-4 w-4 text-[#263E32] shrink-0" aria-hidden="true" />
              </div>
              <p className="text-2xl font-semibold text-[#232923] tabular-nums">
                {stat.value}
              </p>
            </div>
          );
          return stat.href ? (
            <Link key={stat.label} href={stat.href} className="block">
              {card}
            </Link>
          ) : (
            <div key={stat.label}>{card}</div>
          );
        })}
      </div>

      {/* Platform Status Row */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="rounded-[6px] border border-[#E6D4B7] bg-white p-5 space-y-1.5">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-semibold uppercase tracking-[0.08em] text-[#62685F]">
              Website Publication
            </span>
            <Globe className="h-4 w-4 text-[#263E32]" aria-hidden="true" />
          </div>
          <p className="text-sm font-semibold text-[#232923]">
            {data.publishedPropertiesCount > 0
              ? `${data.publishedPropertiesCount} live ${
                  data.publishedPropertiesCount === 1 ? "property" : "properties"
                }`
              : "No published properties yet"}
          </p>
          <p className="text-xs text-[#62685F] leading-[1.5]">
            Published updates sync directly to public routes and the dynamic sitemap without redeployment.
          </p>
        </div>

        <div className="rounded-[6px] border border-[#E6D4B7] bg-white p-5 space-y-1.5">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-semibold uppercase tracking-[0.08em] text-[#62685F]">
              Smoobu Integration
            </span>
            <PlugZap className="h-4 w-4 text-[#263E32]" aria-hidden="true" />
          </div>
          <p className="text-sm font-semibold text-[#232923]">
            {data.smoobuReady ? "Credentials Present (Phase 5)" : "Not Configured"}
          </p>
          <p className="text-xs text-[#62685F] leading-[1.5]">
            Enquiry-only mode is active. Live Smoobu and Booking.com synchronization are scheduled for Phase 5.
          </p>
        </div>

        <div className="rounded-[6px] border border-[#E6D4B7] bg-white p-5 space-y-1.5">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-semibold uppercase tracking-[0.08em] text-[#62685F]">
              Reservations &amp; Revenue
            </span>
            <CalendarRange className="h-4 w-4 text-[#263E32]" aria-hidden="true" />
          </div>
          <p className="text-sm font-semibold text-[#232923]">
            Awaiting Smoobu Connection
          </p>
          <p className="text-xs text-[#62685F] leading-[1.5]">
            No occupancy, revenue, or reservation metrics are shown until live channel sync is configured.
          </p>
        </div>
      </div>

      {/* Recently Updated Tables & Activity */}
      <div className="grid grid-cols-1 xl:grid-cols-2 gap-4">
        {/* Recent Properties */}
        <section className="rounded-[6px] border border-[#E6D4B7] bg-white overflow-hidden">
          <div className="flex items-center justify-between px-5 py-3.5 border-b border-[#F8F5EE]">
            <h2 className="text-sm font-semibold text-[#232923]">
              Recently Updated Properties
            </h2>
            <Link
              href="/admin/properties"
              className="text-xs font-semibold text-[#263E32] hover:underline"
            >
              View all
            </Link>
          </div>
          {data.recentProperties.length === 0 ? (
            <p className="p-5 text-xs text-[#62685F]">No accessible properties found.</p>
          ) : (
            <ul className="divide-y divide-[#F8F5EE]">
              {data.recentProperties.map((prop) => (
                <li key={prop.id}>
                  <Link
                    href={`/admin/properties/${prop.id}`}
                    className="flex items-center justify-between gap-3 px-5 py-3 hover:bg-[#F8F5EE]/60 transition-colors"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="h-9 w-12 rounded-[3px] bg-[#F8F5EE] overflow-hidden shrink-0">
                        {prop.coverUrl ? (
                          <img
                            src={prop.coverUrl}
                            alt={prop.coverAlt}
                            className="h-full w-full object-cover"
                          />
                        ) : null}
                      </div>
                      <div className="min-w-0">
                        <p className="truncate text-sm font-medium text-[#232923]">
                          {prop.name}
                        </p>
                        <p className="truncate text-[11px] text-[#62685F]">
                          {[prop.city, prop.island].filter(Boolean).join(", ") || prop.slug}
                          {" · "}
                          {prop.roomCount} {prop.roomCount === 1 ? "room" : "rooms"}
                        </p>
                      </div>
                    </div>
                    <div className="flex flex-col items-end gap-1 shrink-0">
                      <StatusBadge status={prop.status} />
                      <span className="text-[10px] text-[#62685F]">
                        {formatRelativeDate(prop.updatedAt)}
                      </span>
                    </div>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </section>

        {/* Recent Accommodations */}
        <section className="rounded-[6px] border border-[#E6D4B7] bg-white overflow-hidden">
          <div className="flex items-center justify-between px-5 py-3.5 border-b border-[#F8F5EE]">
            <h2 className="text-sm font-semibold text-[#232923]">
              Recently Updated Accommodations
            </h2>
            <Link
              href="/admin/rooms"
              className="text-xs font-semibold text-[#263E32] hover:underline"
            >
              View all
            </Link>
          </div>
          {data.recentRooms.length === 0 ? (
            <p className="p-5 text-xs text-[#62685F]">No accommodations configured yet.</p>
          ) : (
            <ul className="divide-y divide-[#F8F5EE]">
              {data.recentRooms.map((room) => (
                <li key={room.id}>
                  <Link
                    href={`/admin/rooms/${room.id}`}
                    className="flex items-center justify-between gap-3 px-5 py-3 hover:bg-[#F8F5EE]/60 transition-colors"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="h-9 w-12 rounded-[3px] bg-[#F8F5EE] overflow-hidden shrink-0">
                        {room.coverUrl ? (
                          <img
                            src={room.coverUrl}
                            alt={room.coverAlt}
                            className="h-full w-full object-cover"
                          />
                        ) : null}
                      </div>
                      <div className="min-w-0">
                        <p className="truncate text-sm font-medium text-[#232923]">
                          {room.name}
                        </p>
                        <p className="truncate text-[11px] text-[#62685F]">
                          {room.propertyName} · Max {room.maxGuests} guests · {room.unitCount} units
                        </p>
                      </div>
                    </div>
                    <div className="flex flex-col items-end gap-1 shrink-0">
                      <StatusBadge status={room.status} />
                      <span className="text-[10px] text-[#62685F]">
                        {formatRelativeDate(room.updatedAt)}
                      </span>
                    </div>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>

      {/* Recent Permitted Activity */}
      <section className="rounded-[6px] border border-[#E6D4B7] bg-white overflow-hidden">
        <div className="flex items-center justify-between px-5 py-3.5 border-b border-[#F8F5EE]">
          <h2 className="text-sm font-semibold text-[#232923] flex items-center gap-2">
            <Clock className="h-4 w-4 text-[#263E32]" aria-hidden="true" />
            <span>Recent Administrative Activity</span>
          </h2>
          <span className="text-[11px] text-[#62685F]">Permitted entries</span>
        </div>
        {data.recentActivity.length === 0 ? (
          <p className="p-5 text-xs text-[#62685F]">
            No administrative activity has been recorded for your accessible scope yet.
          </p>
        ) : (
          <ul className="divide-y divide-[#F8F5EE]">
            {data.recentActivity.map((entry) => (
              <li
                key={entry.id}
                className="flex flex-col sm:flex-row sm:items-center justify-between gap-1 px-5 py-2.5 text-xs"
              >
                <div className="flex items-center gap-2 min-w-0">
                  <span className="font-semibold text-[#232923]">
                    {humanizeAction(entry.action)}
                  </span>
                  <span className="text-[#62685F] truncate">
                    ({entry.entityType})
                  </span>
                </div>
                <span className="text-[11px] text-[#62685F] shrink-0">
                  {new Date(entry.createdAt).toLocaleString("en-GB", {
                    day: "numeric",
                    month: "short",
                    hour: "2-digit",
                    minute: "2-digit",
                  })}
                </span>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
