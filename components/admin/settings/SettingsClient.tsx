"use client";

import { useState } from "react";
import dynamic from "next/dynamic";
import { Save, Send, CheckCircle2, AlertCircle } from "lucide-react";
import type { AdminMediaAssetItem, AdminPropertyListItem } from "@/lib/admin/types";
import type { AdminSiteSettingsView } from "@/lib/admin/phase3b-types";
import {
  saveSettingsDraftAction,
  publishSettingsAction,
} from "@/app/(admin)/admin/settings/actions";
import { PageHeader } from "@/components/admin/ui/PageHeader";
import { StatusBadge } from "@/components/admin/ui/StatusBadge";
import {
  FormField,
  FormSection,
  TabBar,
  adminInputClass,
  adminPrimaryBtnClass,
  adminSecondaryBtnClass,
  adminSelectClass,
  adminTextareaClass,
} from "@/components/admin/ui/FormPrimitives";
import { useToast } from "@/components/admin/ui/ToastProvider";
import { EntityFrenchTranslationsPanel } from "@/components/admin/ui/EntityFrenchTranslationsPanel";

const SITE_SETTINGS_ENTITY_ID = "00000000-0000-4000-8000-000000000001";

const MediaPickerModal = dynamic(
  () => import("@/components/admin/ui/MediaPickerModal").then((m) => m.MediaPickerModal),
  { ssr: false }
);

type SettingsTab = "branding" | "contact" | "localization" | "defaults" | "policies" | "status";

export function SettingsClient({
  initialSettings,
  properties,
  mediaLibrary,
}: {
  initialSettings: AdminSiteSettingsView;
  properties: AdminPropertyListItem[];
  mediaLibrary: AdminMediaAssetItem[];
}) {
  const { pushToast } = useToast();
  const [tab, setTab] = useState<SettingsTab>("branding");
  const [form, setForm] = useState(initialSettings);
  const [assets, setAssets] = useState(mediaLibrary);
  const [pickerSlot, setPickerSlot] = useState<"logoMediaId" | "footerLogoMediaId" | "faviconMediaId" | "defaultOgMediaId" | null>(null);
  const [busy, setBusy] = useState(false);

  const patch = <K extends keyof AdminSiteSettingsView>(key: K, val: AdminSiteSettingsView[K]) =>
    setForm((prev) => ({ ...prev, [key]: val }));

  const payload = {
    brandName: form.brandName,
    siteName: form.siteName,
    propertyType: form.propertyType || null,
    languagesLabel: form.languagesLabel || null,
    tagline: form.tagline || null,
    logoMediaId: form.logoMediaId,
    footerLogoMediaId: form.footerLogoMediaId,
    faviconMediaId: form.faviconMediaId,
    defaultOgMediaId: form.defaultOgMediaId,
    globalPhone: form.globalPhone || null,
    globalWhatsApp: form.globalWhatsApp || null,
    globalEmail: form.globalEmail || null,
    primaryAddress: form.primaryAddress || null,
    defaultLocale: form.defaultLocale,
    defaultTimezone: form.defaultTimezone,
    defaultCurrency: form.defaultCurrency,
    dateFormat: form.dateFormat,
    defaultSeoTitle: form.defaultSeoTitle || null,
    defaultSeoDescription: form.defaultSeoDescription || null,
    defaultCtaLabel: form.defaultCtaLabel || null,
    privacyPolicySummary: form.privacyPolicySummary || null,
  };

  return (
    <div className="space-y-5">
      <PageHeader
        breadcrumbs={[{ label: "Dashboard", href: "/admin" }, { label: "Settings" }]}
        title="Global Website Settings"
        subtitle="Manage branding, default contacts, localization, policies, and verify live system configuration."
        badge={form.hasUnpublishedChanges ? <StatusBadge status="unpublished_changes" /> : undefined}
        actions={
          <>
            <button
              type="button"
              disabled={busy}
              onClick={async () => {
                setBusy(true);
                const r = await saveSettingsDraftAction(payload);
                setBusy(false);
                if (!r.ok) pushToast({ tone: "error", title: "Failed", description: r.error });
                else pushToast({ tone: "success", title: "Settings draft saved" });
              }}
              className={adminSecondaryBtnClass}
            >
              <Save className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Save Draft</span>
            </button>
            <button
              type="button"
              disabled={busy}
              onClick={async () => {
                setBusy(true);
                const r = await publishSettingsAction(payload);
                setBusy(false);
                if (!r.ok) pushToast({ tone: "error", title: "Publish failed", description: r.error });
                else {
                  setForm((prev) => ({ ...prev, hasUnpublishedChanges: false }));
                  pushToast({ tone: "success", title: "Global settings published" });
                }
              }}
              className={adminPrimaryBtnClass}
            >
              <Send className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Publish</span>
            </button>
          </>
        }
      />

      <TabBar
        tabs={[
          { id: "branding", label: "Branding" },
          { id: "contact", label: "Contact" },
          { id: "localization", label: "Localization" },
          { id: "defaults", label: "Website Defaults" },
          { id: "policies", label: "Policies" },
          { id: "status", label: "System Status" },
        ]}
        active={tab}
        onChange={setTab}
      />

      {tab === "branding" && (
        <FormSection title="Branding Identity">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <FormField label="Business Display Name" required>
              <input value={form.brandName} onChange={(e) => patch("brandName", e.target.value)} className={adminInputClass} />
            </FormField>
            <FormField label="Site Title" required>
              <input value={form.siteName} onChange={(e) => patch("siteName", e.target.value)} className={adminInputClass} />
            </FormField>
            <FormField label="Property Type Label">
              <input value={form.propertyType} onChange={(e) => patch("propertyType", e.target.value)} className={adminInputClass} />
            </FormField>
            <FormField label="Languages Label">
              <input value={form.languagesLabel} onChange={(e) => patch("languagesLabel", e.target.value)} className={adminInputClass} />
            </FormField>
          </div>
          <FormField label="Tagline">
            <input value={form.tagline} onChange={(e) => patch("tagline", e.target.value)} className={adminInputClass} />
          </FormField>
          <div className="flex flex-wrap gap-2 pt-2">
            {(
              [
                ["logoMediaId", "Select Logo"],
                ["footerLogoMediaId", "Select Footer Logo"],
                ["faviconMediaId", "Select Favicon"],
                ["defaultOgMediaId", "Select Default OG Image"],
              ] as const
            ).map(([k, label]) => (
              <button key={k} type="button" onClick={() => setPickerSlot(k)} className={adminSecondaryBtnClass}>
                {form[k] ? `Change ${label.replace("Select ", "")}` : label}
              </button>
            ))}
          </div>
        </FormSection>
      )}

      {tab === "contact" && (
        <FormSection title="Global Contact Defaults" description="Property-specific contacts override these values on property pages.">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <FormField label="Global Phone">
              <input value={form.globalPhone} onChange={(e) => patch("globalPhone", e.target.value)} className={adminInputClass} />
            </FormField>
            <FormField label="Global WhatsApp">
              <input value={form.globalWhatsApp} onChange={(e) => patch("globalWhatsApp", e.target.value)} className={adminInputClass} />
            </FormField>
            <FormField label="Global Email">
              <input type="email" value={form.globalEmail} onChange={(e) => patch("globalEmail", e.target.value)} className={adminInputClass} />
            </FormField>
            <FormField label="Primary Business Address">
              <input value={form.primaryAddress} onChange={(e) => patch("primaryAddress", e.target.value)} className={adminInputClass} />
            </FormField>
          </div>
        </FormSection>
      )}

      {tab === "localization" && (
        <div className="space-y-4">
          <FormSection title="Localization Defaults">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <FormField label="Default Language">
                <select value={form.defaultLocale} onChange={(e) => patch("defaultLocale", e.target.value as "en" | "fr")} className={adminSelectClass}>
                  <option value="en">English</option>
                  <option value="fr">French</option>
                </select>
              </FormField>
              <FormField label="Timezone">
                <input value={form.defaultTimezone} onChange={(e) => patch("defaultTimezone", e.target.value)} className={adminInputClass} />
              </FormField>
              <FormField label="Currency">
                <input maxLength={3} value={form.defaultCurrency} onChange={(e) => patch("defaultCurrency", e.target.value.toUpperCase())} className={adminInputClass} />
              </FormField>
              <FormField label="Date Format">
                <select value={form.dateFormat} onChange={(e) => patch("dateFormat", e.target.value as AdminSiteSettingsView["dateFormat"])} className={adminSelectClass}>
                  <option value="DD/MM/YYYY">DD/MM/YYYY</option>
                  <option value="MM/DD/YYYY">MM/DD/YYYY</option>
                  <option value="YYYY-MM-DD">YYYY-MM-DD</option>
                </select>
              </FormField>
            </div>
          </FormSection>

          <EntityFrenchTranslationsPanel
            entityType="site_setting"
            entityId={SITE_SETTINGS_ENTITY_ID}
            title="Global Brand & Footer French Translations (FR)"
            canPublish
            defaultOpen
            fields={[
              { fieldName: "tagline", label: "Site Tagline", enValue: form.tagline },
              { fieldName: "property_type", label: "Property Type Label", enValue: form.propertyType },
              { fieldName: "languages_label", label: "Languages Label", enValue: form.languagesLabel },
              { fieldName: "default_cta_label", label: "Default CTA Label", enValue: form.defaultCtaLabel },
              {
                fieldName: "privacy_policy_summary",
                label: "Privacy Policy Summary",
                enValue: form.privacyPolicySummary,
                multiline: true,
              },
            ]}
          />
        </div>
      )}

      {tab === "defaults" && (
        <FormSection title="Website Defaults">
          <FormField label="Default SEO Title">
            <input value={form.defaultSeoTitle} onChange={(e) => patch("defaultSeoTitle", e.target.value)} className={adminInputClass} />
          </FormField>
          <FormField label="Default Meta Description">
            <textarea rows={3} value={form.defaultSeoDescription} onChange={(e) => patch("defaultSeoDescription", e.target.value)} className={adminTextareaClass} />
          </FormField>
          <FormField label="Default Primary CTA Label">
            <input value={form.defaultCtaLabel} onChange={(e) => patch("defaultCtaLabel", e.target.value)} className={adminInputClass} />
          </FormField>
        </FormSection>
      )}

      {tab === "policies" && (
        <FormSection title="Global Privacy & Business Policy" description="Enter only approved legal and privacy policy text.">
          <FormField label="Privacy Policy Summary">
            <textarea rows={5} value={form.privacyPolicySummary} onChange={(e) => patch("privacyPolicySummary", e.target.value)} className={adminTextareaClass} />
          </FormField>
        </FormSection>
      )}

      {tab === "status" && (
        <FormSection title="Live System Configuration Status" description="Secret values are never exposed in this interface.">
          <ul className="divide-y divide-[#F8F5EE] text-xs">
            {[
              { label: "Supabase Connectivity", ok: form.systemStatus.supabaseConfigured, note: "Dedicated L'Escale Vanille project" },
              { label: "Privileged Auth Secret (SUPABASE_SECRET_KEY)", ok: form.systemStatus.secretKeyConfigured, note: "Required for sending admin invitations" },
              { label: "Smoobu Integration Credentials", ok: form.systemStatus.smoobuConfigured, note: "Scheduled for Phase 5" },
              { label: "Site Base URL (NEXT_PUBLIC_SITE_URL)", ok: form.systemStatus.siteUrlConfigured, note: "Used for canonical URLs & sitemap" },
            ].map((row) => (
              <li key={row.label} className="flex items-center justify-between py-3 gap-3">
                <div>
                  <p className="font-semibold text-[#232923]">{row.label}</p>
                  <p className="text-[#62685F]">{row.note}</p>
                </div>
                <span className={`inline-flex items-center gap-1 font-semibold ${row.ok ? "text-[#263E32]" : "text-[#7A4B16]"}`}>
                  {row.ok ? <CheckCircle2 className="h-4 w-4" aria-hidden="true" /> : <AlertCircle className="h-4 w-4" aria-hidden="true" />}
                  <span>{row.ok ? "Configured" : "Not Configured"}</span>
                </span>
              </li>
            ))}
          </ul>
        </FormSection>
      )}

      {pickerSlot && properties[0] && (
        <MediaPickerModal
          open={Boolean(pickerSlot)}
          propertyId={properties[0].id}
          assets={assets}
          selectedIds={form[pickerSlot] ? [form[pickerSlot] as string] : []}
          onClose={() => setPickerSlot(null)}
          onAssetUploaded={(a) => setAssets((prev) => [a, ...prev])}
          onSelect={(chosen) => {
            if (chosen[0]) patch(pickerSlot, chosen[0].id);
          }}
        />
      )}
    </div>
  );
}
