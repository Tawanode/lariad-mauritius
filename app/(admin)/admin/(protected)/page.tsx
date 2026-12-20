import type { Metadata } from "next";
import { cookies } from "next/headers";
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
  canCreateProperty,
  canManageUnits,
  canMutateContent,
} from "@/lib/auth/roles";
import {
  ADMIN_LOCALE_COOKIE,
  getAdminDictionary,
  parseAdminLocale,
} from "@/lib/admin/i18n";
import { getAdminDashboardData } from "@/lib/admin/repositories";
import { getAdminReservationMetrics } from "@/lib/admin/reservations-repositories";
import { canAccessModule } from "@/lib/auth/roles";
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
  const showReservations = canAccessModule(session.profile.role, "reservations");
  const [data, resMetrics, cookieStore] = await Promise.all([
    getAdminDashboardData(session),
    showReservations ? getAdminReservationMetrics() : Promise.resolve(null),
    cookies(),
  ]);
  const locale = parseAdminLocale(cookieStore.get(ADMIN_LOCALE_COOKIE)?.value);
  const t = getAdminDictionary(locale);
  const roleLabel = t.roles[session.profile.role];

  const allowCreateProp = canCreateProperty(session.profile.role);
  const allowMutate = canMutateContent(session.profile.role);
  const allowRooms =
    session.profile.role === "super_admin" ||
    session.profile.role === "property_manager";
  const showUnits = canManageUnits(session.profile.role) || session.profile.role === "operations_viewer";

  return (
    <div className="space-y-6">
      <PageHeader
        title={t.dashboard.title}
        subtitle={`${t.dashboard.signedInAs} ${roleLabel}${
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
                <span>{t.dashboard.addProperty}</span>
              </Link>
            )}
            {allowRooms && (
              <Link href="/admin/rooms/new" className={adminSecondaryBtnClass}>
                <BedDouble className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{t.dashboard.addAccommodation}</span>
              </Link>
            )}
            {allowMutate && (
              <Link href="/admin/media" className={adminSecondaryBtnClass}>
                <Upload className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{t.dashboard.uploadMedia}</span>
              </Link>
            )}
            <Link
              href="/"
              target="_blank"
              rel="noopener noreferrer"
              className={adminSecondaryBtnClass}
            >
              <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{t.dashboard.viewPublicSite}</span>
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
            label: t.dashboard.stats.properties,
            value: data.accessiblePropertiesCount,
            icon: Building2,
            href: "/admin/properties",
          },
          {
            label: t.dashboard.stats.published,
            value: data.publishedPropertiesCount,
            icon: CheckCircle2,
            href: "/admin/properties?status=published",
          },
          {
            label: t.dashboard.stats.drafts,
            value: data.draftPropertiesCount,
            icon: FileEdit,
            href: "/admin/properties?status=draft",
          },
          {
            label: t.dashboard.stats.accommodations,
            value: data.roomCategoriesCount,
            icon: BedDouble,
            href: "/admin/rooms",
          },
          {
            label: t.dashboard.stats.bookableUnits,
            value: showUnits ? data.bookableUnitsCount : "—",
            icon: DoorOpen,
            href: showUnits ? "/admin/units" : undefined,
          },
          {
            label: t.dashboard.stats.mediaAssets,
            value: data.mediaAssetsCount,
            icon: Images,
            href: "/admin/media",
          },
        ].map((stat) => {
          const Icon = stat.icon;
          const card = (
            <div className="rounded-[6px] border border-[#E6D4B7] bg-white p-4 space-y-2 hover:border-[#263E32]/40 transition-colors h-full">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] font-semibold uppercase tracking-[0.06em] text-[#62685F] leading-tight break-words">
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
              {t.dashboard.websitePublication}
            </span>
            <Globe className="h-4 w-4 text-[#263E32]" aria-hidden="true" />
          </div>
          <p className="text-sm font-semibold text-[#232923]">
            {data.publishedPropertiesCount > 0
              ? `${data.publishedPropertiesCount} ${
                  data.publishedPropertiesCount === 1
                    ? t.dashboard.livePropertySingular
                    : t.dashboard.livePropertyPlural
                }`
              : t.dashboard.noPublishedProperties}
          </p>
          <p className="text-xs text-[#62685F] leading-[1.5]">
            {t.dashboard.publishedSyncDesc}
          </p>
        </div>

        <div className="rounded-[6px] border border-[#E6D4B7] bg-white p-5 space-y-1.5">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-semibold uppercase tracking-[0.08em] text-[#62685F]">
              {t.dashboard.smoobuIntegration}
            </span>
            <PlugZap className="h-4 w-4 text-[#263E32]" aria-hidden="true" />
          </div>
          <p className="text-sm font-semibold text-[#232923]">
            {resMetrics?.connectionStatus === "connected_verified"
              ? "Connected & Verified"
              : data.smoobuReady
                ? t.dashboard.credentialsPresent
                : t.dashboard.notConfigured}
          </p>
          <p className="text-xs text-[#62685F] leading-[1.5]">
            {resMetrics?.lastSyncAt
              ? `Last sync ${new Date(resMetrics.lastSyncAt).toLocaleString("en-GB", {
                  day: "numeric",
                  month: "short",
                  hour: "2-digit",
                  minute: "2-digit",
                })} (${resMetrics.lastSyncStatus ?? "unknown"}).`
              : t.dashboard.configureSmoobuDesc}
          </p>
        </div>

        <div className="rounded-[6px] border border-[#E6D4B7] bg-white p-5 space-y-1.5">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-semibold uppercase tracking-[0.08em] text-[#62685F]">
              {t.dashboard.reservationsAndOccupancy}
            </span>
            <CalendarRange className="h-4 w-4 text-[#263E32]" aria-hidden="true" />
          </div>
          <p className="text-sm font-semibold text-[#232923]">
            {resMetrics && resMetrics.totalActiveCount > 0
              ? `${resMetrics.totalActiveCount} Active Reservation${resMetrics.totalActiveCount === 1 ? "" : "s"}`
              : t.dashboard.noSyncedReservations}
          </p>
          <p className="text-xs text-[#62685F] leading-[1.5]">
            {resMetrics && resMetrics.occupancyPctToday !== null
              ? `Verified occupancy today: ${resMetrics.occupancyPctToday}% (${resMetrics.currentlyStaying}/${resMetrics.mappedActiveUnitCount} mapped units).`
              : t.dashboard.occupancyNeedsUnitsDesc}
          </p>
        </div>
      </div>

      {/* Operational Reservation Metrics (authorized roles only) */}
      {showReservations && resMetrics && (
        <section className="rounded-[6px] border border-[#E6D4B7] bg-white p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-sm font-semibold text-[#232923]">
                {t.dashboard.reservationOperations} ({resMetrics.todayTahiti} · Pacific/Tahiti)
              </h2>
              <p className="text-[11px] text-[#62685F]">
                {t.dashboard.derivedFromSmoobuDesc}
              </p>
            </div>
            <div className="flex gap-2 text-xs">
              <Link href="/admin/reservations" className="font-semibold text-[#263E32] hover:underline">
                {t.dashboard.viewReservations}
              </Link>
              <span className="text-[#D8CBB3]">|</span>
              <Link href="/admin/calendar" className="font-semibold text-[#263E32] hover:underline">
                {t.dashboard.openCalendar}
              </Link>
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-3 text-xs">
            {[
              { label: t.dashboard.metrics.arrivalsToday, value: resMetrics.arrivalsToday },
              { label: t.dashboard.metrics.departuresToday, value: resMetrics.departuresToday },
              { label: t.dashboard.metrics.currentlyStaying, value: resMetrics.currentlyStaying },
              { label: t.dashboard.metrics.upcomingConfirmed, value: resMetrics.upcomingConfirmed },
              { label: t.dashboard.metrics.confirmed, value: resMetrics.confirmedCount },
              { label: t.dashboard.metrics.blockedInventory, value: resMetrics.blockedCount },
              { label: t.dashboard.metrics.cancelled, value: resMetrics.cancelledCount },
              {
                label: t.dashboard.metrics.unresolvedMappings,
                value:
                  session.profile.role === "super_admin"
                    ? resMetrics.unresolvedMappings
                    : "—",
              },
            ].map((m) => (
              <div
                key={m.label}
                className="rounded-[4px] border border-[#F8F5EE] bg-[#F8F5EE]/60 p-3"
              >
                <p className="text-[10px] uppercase tracking-wider text-[#62685F]">{m.label}</p>
                <p className="mt-1 text-lg font-semibold text-[#232923] tabular-nums">{m.value}</p>
              </div>
            ))}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-1 text-xs">
            <div className="rounded-[4px] border border-[#F8F5EE] p-3 space-y-1.5">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-[#62685F]">
                {t.dashboard.metrics.activeByChannel}
              </p>
              {Object.keys(resMetrics.byChannel).length === 0 ? (
                <p className="text-[#62685F]">{t.dashboard.noChannelData}</p>
              ) : (
                <div className="flex flex-wrap gap-2">
                  {Object.entries(resMetrics.byChannel).map(([ch, count]) => (
                    <span
                      key={ch}
                      className="rounded-[3px] border border-[#E6D4B7] bg-white px-2 py-0.5 font-medium text-[#232923]"
                    >
                      {ch.replace(/_/g, " ")}: {count}
                    </span>
                  ))}
                </div>
              )}
            </div>

            <div className="rounded-[4px] border border-[#F8F5EE] p-3 space-y-1.5">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-[#62685F]">
                {t.dashboard.metrics.grossByCurrency}
              </p>
              {Object.keys(resMetrics.grossBookedByCurrency).length === 0 ? (
                <p className="text-[#62685F]">{t.dashboard.noFinancialData}</p>
              ) : (
                <div className="flex flex-wrap gap-2">
                  {Object.entries(resMetrics.grossBookedByCurrency).map(([cur, total]) => (
                    <span
                      key={cur}
                      className="rounded-[3px] border border-[#E6D4B7] bg-white px-2 py-0.5 font-semibold text-[#232923] tabular-nums"
                    >
                      {total.toLocaleString("en-US", {
                        minimumFractionDigits: 0,
                        maximumFractionDigits: 2,
                      })}{" "}
                      {cur}
                    </span>
                  ))}
                </div>
              )}
            </div>
          </div>
        </section>
      )}

      {/* Recently Updated Tables & Activity */}
      <div className="grid grid-cols-1 xl:grid-cols-2 gap-4">
        {/* Recent Properties */}
        <section className="rounded-[6px] border border-[#E6D4B7] bg-white overflow-hidden">
          <div className="flex items-center justify-between px-5 py-3.5 border-b border-[#F8F5EE]">
            <h2 className="text-sm font-semibold text-[#232923]">
              {t.dashboard.recentProperties}
            </h2>
            <Link
              href="/admin/properties"
              className="text-xs font-semibold text-[#263E32] hover:underline"
            >
              {t.dashboard.viewAll}
            </Link>
          </div>
          {data.recentProperties.length === 0 ? (
            <p className="p-5 text-xs text-[#62685F]">{t.dashboard.noRecentProperties}</p>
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
                            loading="lazy"
                            decoding="async"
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
              {t.dashboard.recentAccommodations}
            </h2>
            <Link
              href="/admin/rooms"
              className="text-xs font-semibold text-[#263E32] hover:underline"
            >
              {t.dashboard.viewAll}
            </Link>
          </div>
          {data.recentRooms.length === 0 ? (
            <p className="p-5 text-xs text-[#62685F]">{t.dashboard.noRecentRooms}</p>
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
                            loading="lazy"
                            decoding="async"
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
            <span>{t.dashboard.recentActivity}</span>
          </h2>
          <span className="text-[11px] text-[#62685F]">{t.dashboard.permittedEntries}</span>
        </div>
        {data.recentActivity.length === 0 ? (
          <p className="p-5 text-xs text-[#62685F]">
            {t.dashboard.noRecentActivity}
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
