"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import {
  CheckCircle2,
  ExternalLink,
  Link2,
  RefreshCw,
  ShieldAlert,
  ShieldCheck,
  WifiOff,
} from "lucide-react";
import type { AdminIntegrationsDashboardData } from "@/lib/admin/integrations-types";
import type { AdminSyncMonitoringData } from "@/lib/admin/reservations-types";
import type { BookingComConnectionStatus } from "@/lib/integrations/smoobu/types";
import type { BookingMode } from "@/types/database";
import {
  disableAccommodationMappingAction,
  refreshSmoobuAccommodationsAction,
  testSmoobuConnectionAction,
  updateBookingComStatusAction,
  updatePropertyBookingConfigAction,
  updateRoomBookingUrlAction,
  upsertAccommodationMappingAction,
} from "@/app/(admin)/admin/integrations/actions";
import {
  retryWebhookEventAction,
  toggleScheduledSyncAction,
  triggerManualSyncAction,
} from "@/app/(admin)/admin/reservations/actions";
import { PageHeader } from "@/components/admin/ui/PageHeader";
import {
  FormField,
  FormSection,
  adminInputClass,
  adminPrimaryBtnClass,
  adminSecondaryBtnClass,
  adminSelectClass,
  adminTextareaClass,
} from "@/components/admin/ui/FormPrimitives";
import { useToast } from "@/components/admin/ui/ToastProvider";
import { useAdminLocale } from "@/components/admin/AdminLocaleProvider";

const STATUS_BADGE: Record<string, { label: string; cls: string }> = {
  not_configured: {
    label: "Not Configured",
    cls: "bg-[#B87D3B]/15 text-[#6B4214] border-[#B87D3B]/35",
  },
  configured_unverified: {
    label: "Configured (Unverified)",
    cls: "bg-[#263E32]/10 text-[#263E32] border-[#263E32]/25",
  },
  connected_verified: {
    label: "Connected & Verified",
    cls: "bg-[#263E32] text-[#F8F5EE] border-[#263E32]",
  },
  auth_failed: {
    label: "Authentication Failed",
    cls: "bg-[#9E3A2A]/12 text-[#9E3A2A] border-[#9E3A2A]/35",
  },
  permission_denied: {
    label: "Permission Denied",
    cls: "bg-[#9E3A2A]/12 text-[#9E3A2A] border-[#9E3A2A]/35",
  },
  temporarily_unavailable: {
    label: "Temporarily Unavailable",
    cls: "bg-[#B87D3B]/15 text-[#6B4214] border-[#B87D3B]/35",
  },
  disabled: {
    label: "Disabled",
    cls: "bg-[#F8F5EE] text-[#62685F] border-[#D8CBB3]",
  },
};

export function IntegrationsClient({
  data,
  syncMonitoring,
}: {
  data: AdminIntegrationsDashboardData;
  syncMonitoring: AdminSyncMonitoringData;
}) {
  const router = useRouter();
  const { pushToast } = useToast();
  const { t } = useAdminLocale();
  const [tab, setTab] = useState<
    "overview" | "mapping" | "booking" | "sync" | "readiness"
  >("overview");
  const [busy, setBusy] = useState<string | null>(null);
  const [importFrom, setImportFrom] = useState("");
  const [importTo, setImportTo] = useState("");

  // Mapping form state
  const [extId, setExtId] = useState("");
  const [extName, setExtName] = useState("");
  const [mapPropId, setMapPropId] = useState(data.properties[0]?.id ?? "");
  const [mapUnitId, setMapUnitId] = useState("");
  const [mapNotes, setMapNotes] = useState("");

  // Booking.com status state
  const [bookingComStatus, setBookingComStatus] =
    useState<BookingComConnectionStatus>(
      data.account?.bookingComStatus ?? "not_established"
    );
  const [bookingComNotes, setBookingComNotes] = useState(
    data.account?.bookingComNotes ?? ""
  );

  // Per-property booking config draft state
  const [bookingDrafts, setBookingDrafts] = useState<
    Record<
      string,
      {
        mode: BookingMode;
        hostedUrl: string;
        embedUrl: string;
        ctaLabel: string;
        enquiryFallbackEnabled: boolean;
      }
    >
  >(() => {
    const out: Record<
      string,
      {
        mode: BookingMode;
        hostedUrl: string;
        embedUrl: string;
        ctaLabel: string;
        enquiryFallbackEnabled: boolean;
      }
    > = {};
    for (const cfg of data.bookingConfigs) {
      out[cfg.id] = {
        mode: cfg.bookingMode,
        hostedUrl: cfg.smoobuBookingUrl ?? "",
        embedUrl: cfg.smoobuEmbedUrl ?? "",
        ctaLabel: cfg.bookingCtaLabel ?? "Book Your Stay",
        enquiryFallbackEnabled: cfg.enquiryFallbackEnabled,
      };
    }
    return out;
  });

  const [roomLinkDrafts, setRoomLinkDrafts] = useState<Record<string, string>>(() => {
    const out: Record<string, string> = {};
    for (const cfg of data.bookingConfigs) {
      for (const r of cfg.roomLinks) {
        out[r.roomCategoryId] = r.bookingUrlOverride ?? "";
      }
    }
    return out;
  });

  const statusKey = data.account?.connectionStatus ?? "not_configured";
  const badge = STATUS_BADGE[statusKey] ?? STATUS_BADGE.not_configured;
  const filteredUnits = data.units.filter((u) => u.propertyId === mapPropId);

  const handleTestConnection = async () => {
    setBusy("test");
    const res = await testSmoobuConnectionAction();
    setBusy(null);
    if (!res.ok) {
      pushToast({
        tone: "error",
        title: "Connection check did not succeed",
        description: res.error,
      });
    } else {
      pushToast({
        tone: "success",
        title: "Smoobu connection verified",
        description: res.data.message,
      });
    }
    router.refresh();
  };

  const handleRefreshAccommodations = async () => {
    setBusy("discover");
    const res = await refreshSmoobuAccommodationsAction();
    setBusy(null);
    if (!res.ok) {
      pushToast({
        tone: "error",
        title: "Discovery unavailable",
        description: res.error,
      });
    } else {
      pushToast({
        tone: "success",
        title: `Discovered ${res.data.count} accommodation(s)`,
      });
    }
    router.refresh();
  };

  return (
    <div className="space-y-5">
      <PageHeader
        breadcrumbs={[
          { label: "Dashboard", href: "/admin" },
          { label: "Integrations" },
        ]}
        title={t.integrations.title}
        subtitle={t.integrations.subtitle}
        actions={
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              disabled={busy !== null}
              onClick={handleRefreshAccommodations}
              className={adminSecondaryBtnClass}
            >
              <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{busy === "discover" ? "…" : t.integrations.refreshAccommodations}</span>
            </button>
            <button
              type="button"
              disabled={busy !== null}
              onClick={handleTestConnection}
              className={adminPrimaryBtnClass}
            >
              <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{busy === "test" ? "…" : t.integrations.testConnection}</span>
            </button>
          </div>
        }
      />

      {!data.credentialsConfigured && (
        <div className="flex items-start gap-2.5 rounded-[6px] border border-[#B87D3B]/40 bg-[#B87D3B]/[0.08] px-4 py-3 text-xs text-[#6B4214]">
          <ShieldAlert className="h-4 w-4 shrink-0 mt-0.5" aria-hidden="true" />
          <p>
            <strong>{t.integrations.credentialsBannerTitle}</strong>{" "}
            <code>SMOOBU_API_KEY</code> / <code>SMOOBU_API_SECRET</code>
          </p>
        </div>
      )}

      {/* Tabs */}
      <div className="flex flex-wrap gap-1 rounded-[6px] border border-[#E6D4B7] bg-white p-1">
        {(
          [
            { id: "overview", label: t.integrations.tabs.overview },
            { id: "mapping", label: `${t.integrations.tabs.mapping} (${data.stats.mappedActiveCount})` },
            { id: "booking", label: t.integrations.tabs.booking },
            { id: "sync", label: `${t.integrations.tabs.sync} (${syncMonitoring.runs.length})` },
            { id: "readiness", label: t.integrations.tabs.readiness },
          ] as const
        ).map((tabItem) => (
          <button
            key={tabItem.id}
            type="button"
            onClick={() => setTab(tabItem.id)}
            className={`rounded-[4px] px-3.5 py-2 text-xs font-semibold transition-colors cursor-pointer ${
              tab === tabItem.id
                ? "bg-[#263E32] text-[#F8F5EE]"
                : "text-[#62685F] hover:bg-[#F8F5EE]"
            }`}
          >
            {tabItem.label}
          </button>
        ))}
      </div>

      {/* Tab 1: Overview & Health */}
      {tab === "overview" && (
        <div className="space-y-5">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="rounded-[6px] border border-[#E6D4B7] bg-white p-4 space-y-1.5">
              <p className="text-[11px] uppercase tracking-wider text-[#62685F]">
                Smoobu Status
              </p>
              <span className={`inline-flex items-center gap-1.5 rounded-[4px] border px-2.5 py-1 text-xs font-semibold ${badge.cls}`}>
                {statusKey === "connected_verified" ? (
                  <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                ) : (
                  <WifiOff className="h-3.5 w-3.5" aria-hidden="true" />
                )}
                {badge.label}
              </span>
            </div>
            <div className="rounded-[6px] border border-[#E6D4B7] bg-white p-4">
              <p className="text-[11px] uppercase tracking-wider text-[#62685F]">
                Discovered Accommodations
              </p>
              <p className="mt-1 text-2xl font-semibold text-[#232923]">
                {data.stats.discoveredCount}
              </p>
            </div>
            <div className="rounded-[6px] border border-[#E6D4B7] bg-white p-4">
              <p className="text-[11px] uppercase tracking-wider text-[#62685F]">
                Active Mapped Units
              </p>
              <p className="mt-1 text-2xl font-semibold text-[#263E32]">
                {data.stats.mappedActiveCount}
              </p>
            </div>
            <div className="rounded-[6px] border border-[#E6D4B7] bg-white p-4">
              <p className="text-[11px] uppercase tracking-wider text-[#62685F]">
                Unmapped Local Units
              </p>
              <p className="mt-1 text-2xl font-semibold text-[#232923]">
                {data.stats.unmappedLocalUnitCount}
              </p>
            </div>
          </div>

          <FormSection
            title="Primary Smoobu Account"
            description="Secrets stay exclusively in server environment variables and Cloudflare Worker secrets — never stored in ordinary database columns."
          >
            <dl className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 text-xs">
              <div>
                <dt className="text-[#62685F]">Authentication Method</dt>
                <dd className="mt-0.5 font-semibold text-[#232923]">
                  HMAC-SHA256 (Web Crypto API)
                </dd>
              </div>
              <div>
                <dt className="text-[#62685F]">API Origin Allowlist</dt>
                <dd className="mt-0.5 font-semibold text-[#232923]">
                  https://login.smoobu.com/api
                </dd>
              </div>
              <div>
                <dt className="text-[#62685F]">API Credentials</dt>
                <dd className="mt-0.5 font-semibold text-[#232923]">
                  {data.credentialsConfigured ? "Configured on server" : "Not configured"}
                </dd>
              </div>
              <div>
                <dt className="text-[#62685F]">Last Verified Check</dt>
                <dd className="mt-0.5 text-[#232923]">
                  {data.account?.lastVerifiedAt
                    ? new Date(data.account.lastVerifiedAt).toLocaleString("en-GB")
                    : "Never verified"}
                </dd>
              </div>
              <div>
                <dt className="text-[#62685F]">Last Failed Check</dt>
                <dd className="mt-0.5 text-[#232923]">
                  {data.account?.lastFailedAt
                    ? new Date(data.account.lastFailedAt).toLocaleString("en-GB")
                    : "None"}
                </dd>
              </div>
              <div>
                <dt className="text-[#62685F]">Last Discovery Refresh</dt>
                <dd className="mt-0.5 text-[#232923]">
                  {data.account?.lastDiscoveryAt
                    ? new Date(data.account.lastDiscoveryAt).toLocaleString("en-GB")
                    : "Not yet refreshed"}
                </dd>
              </div>
            </dl>
            {data.account?.lastError && (
              <p className="rounded-[4px] border border-[#9E3A2A]/30 bg-[#9E3A2A]/[0.06] px-3 py-2 text-xs text-[#6F2217]">
                Last diagnostic: {data.account.lastError}
              </p>
            )}
          </FormSection>
        </div>
      )}

      {/* Tab 2: Accommodation Mapping */}
      {tab === "mapping" && (
        <div className="space-y-5">
          <FormSection
            title="Discovered Smoobu Accommodations"
            description="Read-only snapshot from GET /api/apartments. Discovered items never auto-create website properties."
          >
            {data.discovered.length === 0 ? (
              <p className="text-xs text-[#62685F]">
                No Smoobu accommodations discovered yet. Configure API credentials and click{" "}
                <strong>Refresh Accommodations</strong>.
              </p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="border-b border-[#E6D4B7] bg-[#F8F5EE]/60 text-[11px] uppercase tracking-wider text-[#62685F]">
                      <th className="px-3 py-2">External ID</th>
                      <th className="px-3 py-2">Name</th>
                      <th className="px-3 py-2">Max Guests</th>
                      <th className="px-3 py-2">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#F8F5EE]">
                    {data.discovered.map((d) => (
                      <tr key={d.id}>
                        <td className="px-3 py-2 font-mono">{d.externalAccommodationId}</td>
                        <td className="px-3 py-2 font-medium text-[#232923]">{d.name}</td>
                        <td className="px-3 py-2">{d.maxOccupancy ?? "—"}</td>
                        <td className="px-3 py-2">
                          {d.isAvailableExternally ? "Active in Smoobu" : "Missing externally"}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </FormSection>

          <FormSection
            title="Create or Update Mapping"
            description="Map a verified Smoobu accommodation ID to a local Property → Bookable Unit. Database constraints enforce 1:1 active mapping and property ownership consistency."
          >
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                setBusy("map");
                const res = await upsertAccommodationMappingAction({
                  externalAccommodationId: extId,
                  externalAccommodationName: extName || undefined,
                  propertyId: mapPropId,
                  bookableUnitId: mapUnitId,
                  notes: mapNotes || undefined,
                });
                setBusy(null);
                if (!res.ok) {
                  pushToast({ tone: "error", title: "Mapping rejected", description: res.error });
                } else {
                  setExtId("");
                  setExtName("");
                  setMapUnitId("");
                  setMapNotes("");
                  pushToast({ tone: "success", title: "Mapping saved" });
                  router.refresh();
                }
              }}
              className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 items-end"
            >
              <FormField label="Smoobu Accommodation ID" htmlFor="map-ext-id" required>
                <input
                  id="map-ext-id"
                  required
                  value={extId}
                  onChange={(e) => setExtId(e.target.value)}
                  placeholder="e.g. 1234567"
                  className={adminInputClass}
                />
              </FormField>
              <FormField label="Local Property" htmlFor="map-prop" required>
                <select
                  id="map-prop"
                  required
                  value={mapPropId}
                  onChange={(e) => {
                    setMapPropId(e.target.value);
                    setMapUnitId("");
                  }}
                  className={adminSelectClass}
                >
                  {data.properties.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name}
                    </option>
                  ))}
                </select>
              </FormField>
              <FormField label="Physical Bookable Unit" htmlFor="map-unit" required>
                <select
                  id="map-unit"
                  required
                  value={mapUnitId}
                  onChange={(e) => setMapUnitId(e.target.value)}
                  className={adminSelectClass}
                >
                  <option value="">
                    {filteredUnits.length === 0
                      ? "No units created for this property yet"
                      : "Select bookable unit…"}
                  </option>
                  {filteredUnits.map((u) => (
                    <option key={u.id} value={u.id}>
                      {u.unitCode} — {u.unitName}
                    </option>
                  ))}
                </select>
              </FormField>
              <button
                type="submit"
                disabled={busy !== null || filteredUnits.length === 0}
                className={`${adminPrimaryBtnClass} h-10`}
              >
                <Link2 className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Save Mapping</span>
              </button>
            </form>
          </FormSection>

          <FormSection title="Existing Mappings">
            {data.mappings.length === 0 ? (
              <p className="text-xs text-[#62685F]">No accommodation mappings exist yet.</p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="border-b border-[#E6D4B7] bg-[#F8F5EE]/60 text-[11px] uppercase tracking-wider text-[#62685F]">
                      <th className="px-3 py-2">Smoobu ID</th>
                      <th className="px-3 py-2">Property / Room / Unit</th>
                      <th className="px-3 py-2">Status</th>
                      <th className="px-3 py-2 text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#F8F5EE]">
                    {data.mappings.map((m) => (
                      <tr key={m.id}>
                        <td className="px-3 py-2 font-mono">{m.externalAccommodationId}</td>
                        <td className="px-3 py-2">
                          <span className="font-semibold text-[#232923]">{m.propertyName}</span>
                          {" → "}
                          {m.roomCategoryName}
                          {" → "}
                          <span className="font-mono">{m.unitCode}</span>
                        </td>
                        <td className="px-3 py-2">
                          {m.isActive ? "Active" : "Disabled"}
                        </td>
                        <td className="px-3 py-2 text-right">
                          {m.isActive && (
                            <button
                              type="button"
                              onClick={async () => {
                                const r = await disableAccommodationMappingAction(m.id);
                                if (!r.ok) pushToast({ tone: "error", title: "Failed", description: r.error });
                                else {
                                  pushToast({ tone: "success", title: "Mapping disabled" });
                                  router.refresh();
                                }
                              }}
                              className="text-xs text-[#9E3A2A] hover:underline cursor-pointer"
                            >
                              Disable
                            </button>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </FormSection>
        </div>
      )}

      {/* Tab 3: Booking Engine Configuration */}
      {tab === "booking" && (
        <div className="space-y-4">
          {data.bookingConfigs.map((cfg) => {
            const draft = bookingDrafts[cfg.id] ?? {
              mode: cfg.bookingMode,
              hostedUrl: cfg.smoobuBookingUrl ?? "",
              embedUrl: cfg.smoobuEmbedUrl ?? "",
              ctaLabel: cfg.bookingCtaLabel ?? "Book Your Stay",
              enquiryFallbackEnabled: cfg.enquiryFallbackEnabled,
            };
            return (
              <FormSection
                key={cfg.id}
                title={cfg.name}
                description={`Active units: ${cfg.activeUnitCount} · Mapped units: ${cfg.mappedUnitCount}`}
                actions={
                  <Link
                    href={`/booking?property=${cfg.slug}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className={adminSecondaryBtnClass}
                  >
                    <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Preview /booking</span>
                  </Link>
                }
              >
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <FormField label="Booking Mode" htmlFor={`bm-${cfg.id}`}>
                    <select
                      id={`bm-${cfg.id}`}
                      value={draft.mode}
                      onChange={(e) =>
                        setBookingDrafts((prev) => ({
                          ...prev,
                          [cfg.id]: { ...draft, mode: e.target.value as BookingMode },
                        }))
                      }
                      className={adminSelectClass}
                    >
                      <option value="enquiry_only">Enquiry Only (WhatsApp / Contact)</option>
                      <option value="smoobu_link">Hosted Smoobu Booking Page</option>
                      <option value="smoobu_embed">Embedded Smoobu Booking Engine</option>
                    </select>
                  </FormField>
                  <FormField label="Verified Hosted Booking URL" htmlFor={`bu-${cfg.id}`}>
                    <input
                      id={`bu-${cfg.id}`}
                      value={draft.hostedUrl}
                      placeholder="https://booking.smoobu.com/..."
                      onChange={(e) =>
                        setBookingDrafts((prev) => ({
                          ...prev,
                          [cfg.id]: { ...draft, hostedUrl: e.target.value },
                        }))
                      }
                      className={adminInputClass}
                    />
                  </FormField>
                  <FormField label="Verified Embed Iframe URL" htmlFor={`be-${cfg.id}`}>
                    <input
                      id={`be-${cfg.id}`}
                      value={draft.embedUrl}
                      placeholder="https://login.smoobu.com/en/booking-tool/iframe/..."
                      onChange={(e) =>
                        setBookingDrafts((prev) => ({
                          ...prev,
                          [cfg.id]: { ...draft, embedUrl: e.target.value },
                        }))
                      }
                      className={adminInputClass}
                    />
                  </FormField>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 items-center pt-1">
                  <FormField label="Primary Booking CTA Label" htmlFor={`bl-${cfg.id}`}>
                    <input
                      id={`bl-${cfg.id}`}
                      value={draft.ctaLabel}
                      maxLength={40}
                      placeholder="Book Your Stay"
                      onChange={(e) =>
                        setBookingDrafts((prev) => ({
                          ...prev,
                          [cfg.id]: { ...draft, ctaLabel: e.target.value },
                        }))
                      }
                      className={adminInputClass}
                    />
                  </FormField>
                  <label className="inline-flex items-center gap-2.5 text-sm text-[#232923] pt-5 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={draft.enquiryFallbackEnabled}
                      onChange={(e) =>
                        setBookingDrafts((prev) => ({
                          ...prev,
                          [cfg.id]: { ...draft, enquiryFallbackEnabled: e.target.checked },
                        }))
                      }
                      className="h-4 w-4 rounded border-[#D9CEB8] text-[#263E32] focus:ring-[#263E32]"
                    />
                    <span>Show WhatsApp &amp; direct enquiry fallback</span>
                  </label>
                </div>
                <div className="flex justify-end">
                  <button
                    type="button"
                    disabled={busy !== null}
                    onClick={async () => {
                      setBusy(`bc-${cfg.id}`);
                      const res = await updatePropertyBookingConfigAction({
                        propertyId: cfg.id,
                        bookingMode: draft.mode,
                        smoobuBookingUrl: draft.hostedUrl || undefined,
                        smoobuEmbedUrl: draft.embedUrl || undefined,
                        bookingCtaLabel: draft.ctaLabel || undefined,
                        enquiryFallbackEnabled: draft.enquiryFallbackEnabled,
                      });
                      setBusy(null);
                      if (!res.ok) {
                        pushToast({ tone: "error", title: "Could not update", description: res.error });
                      } else {
                        pushToast({ tone: "success", title: "Booking configuration saved" });
                        router.refresh();
                      }
                    }}
                    className={adminPrimaryBtnClass}
                  >
                    Save Booking Config
                  </button>
                </div>

                {/* Accommodation-Specific Booking Links */}
                {cfg.roomLinks.length > 0 ? (
                  <div className="border-t border-[#E6D4B7] pt-5 space-y-3">
                    <div className="space-y-0.5">
                      <h4 className="text-sm font-semibold text-[#232923]">
                        Accommodation-Specific Booking Links
                      </h4>
                      <p className="text-xs text-[#62685F]">
                        Only HTTPS URLs on booking.smoobu.com or login.smoobu.com are accepted. Unmapped rooms automatically fall back to Enquiry Only.
                      </p>
                    </div>
                    <div className="space-y-3">
                      {cfg.roomLinks.map((rl) => {
                        const roomVal = roomLinkDrafts[rl.roomCategoryId] ?? "";
                        return (
                          <div
                            key={rl.roomCategoryId}
                            className="grid grid-cols-1 lg:grid-cols-12 gap-3 items-end rounded-[6px] border border-[#E6D4B7]/75 bg-[#F8F5EE]/55 p-3.5"
                          >
                            <div className="lg:col-span-4 space-y-1">
                              <p className="text-sm font-medium text-[#232923]">{rl.name}</p>
                              <p className="text-[11px] text-[#62685F]">
                                {rl.mappedExternalId ? (
                                  <span className="inline-flex items-center gap-1 rounded-[4px] bg-[#263E32]/10 px-2 py-0.5 text-[#263E32] font-medium">
                                    Smoobu ID {rl.mappedExternalId}
                                  </span>
                                ) : (
                                  <span className="inline-flex items-center gap-1 rounded-[4px] bg-[#B87D3B]/15 px-2 py-0.5 text-[#6B4214] font-medium">
                                    Unmapped — Enquiry Only
                                  </span>
                                )}
                              </p>
                            </div>
                            <div className="lg:col-span-6">
                              <FormField
                                label="Override Booking URL (optional)"
                                htmlFor={`rl-${rl.roomCategoryId}`}
                              >
                                <input
                                  id={`rl-${rl.roomCategoryId}`}
                                  value={roomVal}
                                  placeholder={rl.autoBookingUrl ?? "Leave blank to use mapped Smoobu URL"}
                                  onChange={(e) =>
                                    setRoomLinkDrafts((prev) => ({
                                      ...prev,
                                      [rl.roomCategoryId]: e.target.value,
                                    }))
                                  }
                                  className={adminInputClass}
                                />
                              </FormField>
                            </div>
                            <div className="lg:col-span-2 flex justify-end">
                              <button
                                type="button"
                                disabled={busy !== null}
                                onClick={async () => {
                                  setBusy(`rl-${rl.roomCategoryId}`);
                                  const res = await updateRoomBookingUrlAction({
                                    roomCategoryId: rl.roomCategoryId,
                                    bookingUrlOverride: roomVal || undefined,
                                  });
                                  setBusy(null);
                                  if (!res.ok) {
                                    pushToast({
                                      tone: "error",
                                      title: "Invalid URL",
                                      description: res.error,
                                    });
                                  } else {
                                    pushToast({
                                      tone: "success",
                                      title: `Saved link for ${rl.name}`,
                                    });
                                    router.refresh();
                                  }
                                }}
                                className={adminSecondaryBtnClass}
                              >
                                Save Link
                              </button>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                ) : null}
              </FormSection>
            );
          })}
        </div>
      )}

      {/* Tab 4: Sync & Webhooks */}
      {tab === "sync" && (
        <div className="space-y-5">
          {/* Phase 6A Operational Health Badges */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3 text-xs">
            <div className="rounded-[6px] border border-[#E6D4B7] bg-white p-4 space-y-1">
              <p className="text-[10px] font-semibold uppercase tracking-wider text-[#62685F]">
                {t.integrations.health.importProgress}
              </p>
              <p className="text-sm font-semibold text-[#232923]">
                {t.importStatus[syncMonitoring.importStatus]}
              </p>
              <p className="text-[11px] text-[#62685F]">
                {syncMonitoring.importStatus === "in_progress" ||
                syncMonitoring.importStatus === "partial_failure"
                  ? `Page ${syncMonitoring.importNextPage}${
                      syncMonitoring.importTotalPages
                        ? ` / ${syncMonitoring.importTotalPages}`
                        : ""
                    } (${syncMonitoring.importProcessedCount} ${t.integrations.health.processed})`
                  : `${syncMonitoring.importProcessedCount} ${t.integrations.health.processed}`}
              </p>
            </div>
            <div className="rounded-[6px] border border-[#E6D4B7] bg-white p-4 space-y-1">
              <p className="text-[10px] font-semibold uppercase tracking-wider text-[#62685F]">
                {t.integrations.health.pendingWebhooks}
              </p>
              <p className="text-xl font-semibold text-[#232923] tabular-nums">
                {syncMonitoring.pendingWebhookCount}
              </p>
            </div>
            <div className="rounded-[6px] border border-[#E6D4B7] bg-white p-4 space-y-1">
              <p className="text-[10px] font-semibold uppercase tracking-wider text-[#62685F]">
                {t.integrations.health.failedWebhooks}
              </p>
              <p
                className={`text-xl font-semibold tabular-nums ${
                  syncMonitoring.failedWebhookCount > 0 ? "text-[#9E3A2A]" : "text-[#232923]"
                }`}
              >
                {syncMonitoring.failedWebhookCount}
              </p>
            </div>
            <div className="rounded-[6px] border border-[#E6D4B7] bg-white p-4 space-y-1">
              <p className="text-[10px] font-semibold uppercase tracking-wider text-[#62685F]">
                {t.integrations.health.lastAttempt}
              </p>
              <p className="text-xs font-medium text-[#232923]">
                {syncMonitoring.lastSyncAttemptedAt
                  ? new Date(syncMonitoring.lastSyncAttemptedAt).toLocaleString("en-GB", {
                      day: "numeric",
                      month: "short",
                      hour: "2-digit",
                      minute: "2-digit",
                    })
                  : t.integrations.health.never}
              </p>
            </div>
            <div className="rounded-[6px] border border-[#E6D4B7] bg-white p-4 space-y-1">
              <p className="text-[10px] font-semibold uppercase tracking-wider text-[#62685F]">
                {t.integrations.health.lastSucceeded}
              </p>
              <p className="text-xs font-medium text-[#263E32]">
                {syncMonitoring.lastSyncSucceededAt
                  ? new Date(syncMonitoring.lastSyncSucceededAt).toLocaleString("en-GB", {
                      day: "numeric",
                      month: "short",
                      hour: "2-digit",
                      minute: "2-digit",
                    })
                  : t.integrations.health.never}
              </p>
            </div>
          </div>

          <FormSection
            title={t.integrations.sync.controlsTitle}
            description={t.integrations.sync.controlsDesc}
          >
            <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-[#F8F5EE]">
              <div className="space-y-0.5 text-xs">
                <p className="font-semibold text-[#232923]">
                  {t.integrations.sync.scheduledLabel}
                </p>
                <p className="text-[#62685F]">
                  <strong className="text-[#232923]">
                    {syncMonitoring.syncEnabled
                      ? t.integrations.sync.enabled
                      : t.integrations.sync.paused}
                  </strong>
                </p>
              </div>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  disabled={busy !== null}
                  onClick={async () => {
                    setBusy("toggle-sync");
                    const res = await toggleScheduledSyncAction(!syncMonitoring.syncEnabled);
                    setBusy(null);
                    if (!res.ok) {
                      pushToast({ tone: "error", title: "Could not update", description: res.error });
                    } else {
                      pushToast({
                        tone: "success",
                        title: res.data.syncEnabled
                          ? t.integrations.sync.enabled
                          : t.integrations.sync.paused,
                      });
                      router.refresh();
                    }
                  }}
                  className={adminSecondaryBtnClass}
                >
                  {syncMonitoring.syncEnabled
                    ? t.integrations.sync.pauseBtn
                    : t.integrations.sync.resumeBtn}
                </button>
                <button
                  type="button"
                  disabled={busy !== null}
                  onClick={async () => {
                    setBusy("sync-now");
                    const res = await triggerManualSyncAction({ triggerType: "manual" });
                    setBusy(null);
                    if (!res.ok) {
                      pushToast({ tone: "error", title: t.errors.syncFailed, description: res.error });
                    } else if (res.data.status === "skipped") {
                      pushToast({
                        tone: "info",
                        title: "Sync skipped",
                        description: res.data.reason ?? t.errors.notConfigured,
                      });
                    } else {
                      pushToast({
                        tone: "success",
                        title: `Sync ${res.data.status}`,
                        description: `Fetched ${res.data.recordsFetched} · Created ${res.data.recordsCreated} · Updated ${res.data.recordsUpdated}`,
                      });
                    }
                    router.refresh();
                  }}
                  className={adminPrimaryBtnClass}
                >
                  <RefreshCw className={`h-3.5 w-3.5 ${busy === "sync-now" ? "animate-spin" : ""}`} aria-hidden="true" />
                  <span>{busy === "sync-now" ? "…" : t.integrations.sync.syncNowBtn}</span>
                </button>
              </div>
            </div>

            <form
              onSubmit={async (e) => {
                e.preventDefault();
                setBusy("initial-import");
                const res = await triggerManualSyncAction({
                  triggerType: "initial",
                  dateFrom: importFrom || undefined,
                  dateTo: importTo || undefined,
                });
                setBusy(null);
                if (!res.ok) {
                  pushToast({ tone: "error", title: "Import failed", description: res.error });
                } else if (res.data.status === "skipped") {
                  pushToast({
                    tone: "info",
                    title: "Import skipped",
                    description: res.data.reason ?? "Credentials not configured.",
                  });
                } else {
                  pushToast({
                    tone: "success",
                    title: `Import ${res.data.status}`,
                    description: `Fetched ${res.data.recordsFetched} · Created ${res.data.recordsCreated} · Unmapped ${res.data.unmappedCount}`,
                  });
                }
                router.refresh();
              }}
              className="grid grid-cols-1 sm:grid-cols-3 gap-3 items-end pt-3"
            >
              <FormField label="Initial Import From (arrival date)" htmlFor="import-from">
                <input
                  id="import-from"
                  type="date"
                  value={importFrom}
                  onChange={(e) => setImportFrom(e.target.value)}
                  className={adminInputClass}
                />
              </FormField>
              <FormField label="Initial Import To (max 366 days)" htmlFor="import-to">
                <input
                  id="import-to"
                  type="date"
                  value={importTo}
                  onChange={(e) => setImportTo(e.target.value)}
                  className={adminInputClass}
                />
              </FormField>
              <button
                type="submit"
                disabled={busy !== null}
                className={`${adminSecondaryBtnClass} h-10`}
              >
                {busy === "initial-import" ? "…" : t.integrations.sync.runBoundedImport}
              </button>
            </form>
          </FormSection>

          <FormSection title={t.integrations.sync.recentRunsTitle} description="Bounded per-run history (max 20 latest executions).">
            {syncMonitoring.runs.length === 0 ? (
              <p className="text-xs text-[#62685F]">{t.integrations.sync.noRuns}</p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="border-b border-[#E6D4B7] bg-[#F8F5EE]/60 text-[11px] uppercase tracking-wider text-[#62685F]">
                      <th className="px-3 py-2">Started</th>
                      <th className="px-3 py-2">Trigger</th>
                      <th className="px-3 py-2">Status</th>
                      <th className="px-3 py-2">Fetched / +New / Upd / Canc</th>
                      <th className="px-3 py-2">Unmapped</th>
                      <th className="px-3 py-2">Duration</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#F8F5EE]">
                    {syncMonitoring.runs.map((r) => (
                      <tr key={r.id}>
                        <td className="px-3 py-2 whitespace-nowrap">
                          {new Date(r.startedAt).toLocaleString("en-GB")}
                        </td>
                        <td className="px-3 py-2 capitalize">{r.triggerType}</td>
                        <td className="px-3 py-2 capitalize font-semibold">{r.status}</td>
                        <td className="px-3 py-2 tabular-nums">
                          {r.recordsFetched} / +{r.recordsCreated} / {r.recordsUpdated} / {r.recordsCancelled}
                        </td>
                        <td className="px-3 py-2 tabular-nums">{r.unmappedCount}</td>
                        <td className="px-3 py-2 tabular-nums">
                          {r.durationMs !== null ? `${r.durationMs} ms` : "—"}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </FormSection>

          <FormSection
            title={t.integrations.sync.webhookQueueTitle}
            description="Durable queue for Smoobu notifications (newReservation, updateReservation, cancelReservation, deleteReservation). Endpoint: POST /api/webhooks/smoobu."
          >
            {syncMonitoring.webhookEvents.length === 0 ? (
              <p className="text-xs text-[#62685F]">{t.integrations.sync.noWebhooks}</p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="border-b border-[#E6D4B7] bg-[#F8F5EE]/60 text-[11px] uppercase tracking-wider text-[#62685F]">
                      <th className="px-3 py-2">Received</th>
                      <th className="px-3 py-2">Action</th>
                      <th className="px-3 py-2">Resource ID</th>
                      <th className="px-3 py-2">Status</th>
                      <th className="px-3 py-2">Retries</th>
                      <th className="px-3 py-2 text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#F8F5EE]">
                    {syncMonitoring.webhookEvents.map((e) => (
                      <tr key={e.id}>
                        <td className="px-3 py-2 whitespace-nowrap">
                          {new Date(e.receivedAt).toLocaleString("en-GB")}
                        </td>
                        <td className="px-3 py-2 font-mono">{e.action ?? "—"}</td>
                        <td className="px-3 py-2 font-mono">{e.externalResourceId ?? "—"}</td>
                        <td className="px-3 py-2">
                          <span>{e.processingStatus}</span>
                          {e.errorMessage && (
                            <p className="text-[10px] text-[#9E3A2A]">{e.errorMessage}</p>
                          )}
                        </td>
                        <td className="px-3 py-2 tabular-nums">{e.retryCount}</td>
                        <td className="px-3 py-2 text-right">
                          {(e.processingStatus === "failed" ||
                            e.processingStatus === "retry_pending") && (
                            <button
                              type="button"
                              disabled={busy !== null}
                              onClick={async () => {
                                setBusy(`retry-${e.id}`);
                                const res = await retryWebhookEventAction(e.id);
                                setBusy(null);
                                if (!res.ok) {
                                  pushToast({ tone: "error", title: "Retry failed", description: res.error });
                                } else {
                                  pushToast({ tone: "success", title: "Event queued for retry" });
                                  router.refresh();
                                }
                              }}
                              className="text-xs font-semibold text-[#263E32] hover:underline cursor-pointer"
                            >
                              Retry
                            </button>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </FormSection>
        </div>
      )}

      {/* Tab 5: Channels, Webhooks & Sync Readiness */}
      {tab === "readiness" && (
        <div className="space-y-5">
          <FormSection
            title="Booking.com Channel Representation"
            description="Booking.com reservations flow through Smoobu's channel manager. Smoobu API authentication alone does not prove Booking.com is connected."
          >
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <FormField label="Booking.com Connection Status" htmlFor="bcom-status">
                <select
                  id="bcom-status"
                  value={bookingComStatus}
                  onChange={(e) =>
                    setBookingComStatus(e.target.value as BookingComConnectionStatus)
                  }
                  className={adminSelectClass}
                >
                  <option value="not_established">Connection Not Established</option>
                  <option value="client_reported_unverified">Client-Reported (Unverified)</option>
                  <option value="confirmed">Channel Connection Confirmed</option>
                  <option value="unavailable">Status Unavailable</option>
                </select>
              </FormField>
              <FormField label="Notes" htmlFor="bcom-notes">
                <textarea
                  id="bcom-notes"
                  rows={2}
                  value={bookingComNotes}
                  onChange={(e) => setBookingComNotes(e.target.value)}
                  className={adminTextareaClass}
                />
              </FormField>
            </div>
            <div className="flex justify-end">
              <button
                type="button"
                disabled={busy !== null}
                onClick={async () => {
                  setBusy("bcom");
                  const r = await updateBookingComStatusAction({
                    status: bookingComStatus,
                    notes: bookingComNotes || undefined,
                  });
                  setBusy(null);
                  if (!r.ok) pushToast({ tone: "error", title: "Failed", description: r.error });
                  else {
                    pushToast({ tone: "success", title: "Booking.com status updated" });
                    router.refresh();
                  }
                }}
                className={adminPrimaryBtnClass}
              >
                Save Channel Status
              </button>
            </div>
          </FormSection>

          <FormSection title="Webhook & Scheduled Sync Configuration">
            <ul className="space-y-2 text-xs text-[#232923]">
              <li>
                <strong>Webhook Secret (<code>SMOOBU_WEBHOOK_SECRET</code>):</strong>{" "}
                {data.webhookSecretConfigured ? "Configured" : "Not configured"} — public endpoint{" "}
                <code>POST /api/webhooks/smoobu</code> returns <code>503</code> safely while unconfigured.
              </li>
              <li>
                <strong>Cron Secret (<code>CRON_SECRET</code>):</strong>{" "}
                {data.cronSecretConfigured ? "Configured" : "Not configured"} — Cloudflare Cron{" "}
                <code>*/30 * * * *</code> triggers{" "}
                <code>/api/cron/smoobu-sync</code> (skips safely if credentials absent or sync paused).
              </li>
              <li>
                <strong>Reservation Sync Engine:</strong> Active (read-only mirror with account-scoped locking and fetch-on-notification webhook processing).
              </li>
            </ul>
          </FormSection>
        </div>
      )}
    </div>
  );
}
