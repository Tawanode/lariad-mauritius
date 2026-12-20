"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { AlertTriangle, Save, Send, Plus } from "lucide-react";
import type { AdminMediaAssetItem, AdminPropertyListItem } from "@/lib/admin/types";
import type { AdminRedirectRow, AdminSeoRow } from "@/lib/admin/phase3b-types";
import {
  createSlugRedirectAction,
  saveSeoRecordAction,
  toggleSlugRedirectAction,
} from "@/app/(admin)/admin/seo/actions";
import { PageHeader } from "@/components/admin/ui/PageHeader";
import { StatusBadge } from "@/components/admin/ui/StatusBadge";
import {
  FormField,
  FormSection,
  TabBar,
  adminInputClass,
  adminPrimaryBtnClass,
  adminSecondaryBtnClass,
  adminTextareaClass,
} from "@/components/admin/ui/FormPrimitives";
import { MediaPickerModal } from "@/components/admin/ui/MediaPickerModal";
import { useToast } from "@/components/admin/ui/ToastProvider";

export function SeoManagerClient({
  rows,
  redirects,
  duplicateTitles,
  duplicateDescriptions,
  missingAltMediaCount,
  sitemapPaths,
  properties,
  mediaLibrary,
  isSuperAdmin,
  canPublish,
}: {
  rows: AdminSeoRow[];
  redirects: AdminRedirectRow[];
  duplicateTitles: string[];
  duplicateDescriptions: string[];
  missingAltMediaCount: number;
  sitemapPaths: string[];
  properties: AdminPropertyListItem[];
  mediaLibrary: AdminMediaAssetItem[];
  isSuperAdmin: boolean;
  canPublish: boolean;
}) {
  const router = useRouter();
  const { pushToast } = useToast();

  const [tab, setTab] = useState<"metadata" | "sitemap" | "redirects">("metadata");
  const [selected, setSelected] = useState<AdminSeoRow | null>(rows[0] ?? null);
  const [draftTitle, setDraftTitle] = useState(selected?.draftTitle ?? selected?.publishedTitle ?? "");
  const [draftDesc, setDraftDesc] = useState(selected?.draftDescription ?? selected?.publishedDescription ?? "");
  const [draftOgTitle, setDraftOgTitle] = useState(selected?.draftOgTitle ?? selected?.publishedOgTitle ?? "");
  const [draftOgDesc, setDraftOgDesc] = useState(selected?.draftOgDescription ?? selected?.publishedOgDescription ?? "");
  const [canonicalPath, setCanonicalPath] = useState(selected?.canonicalPath ?? "");
  const [ogMediaId, setOgMediaId] = useState<string | null>(selected?.ogMediaId ?? null);
  const [noindex, setNoindex] = useState(selected?.noindex ?? false);
  const [pickerOpen, setPickerOpen] = useState(false);
  const [assets, setAssets] = useState(mediaLibrary);
  const [busy, setBusy] = useState(false);

  const [srcPath, setSrcPath] = useState("");
  const [destPath, setDestPath] = useState("");

  const selectRow = (row: AdminSeoRow) => {
    setSelected(row);
    setDraftTitle(row.draftTitle ?? row.publishedTitle ?? "");
    setDraftDesc(row.draftDescription ?? row.publishedDescription ?? "");
    setDraftOgTitle(row.draftOgTitle ?? row.publishedOgTitle ?? "");
    setDraftOgDesc(row.draftOgDescription ?? row.publishedOgDescription ?? "");
    setCanonicalPath(row.canonicalPath ?? "");
    setOgMediaId(row.ogMediaId);
    setNoindex(row.noindex);
  };

  const handleSave = async (publishNow: boolean) => {
    if (!selected) return;
    setBusy(true);
    const res = await saveSeoRecordAction(
      {
        entityType: selected.entityType,
        entityId: selected.entityId,
        locale: selected.locale,
        draftTitle: draftTitle.trim() || null,
        draftDescription: draftDesc.trim() || null,
        draftOgTitle: draftOgTitle.trim() || null,
        draftOgDescription: draftOgDesc.trim() || null,
        canonicalPath: canonicalPath.trim() || null,
        ogMediaId,
        noindex,
      },
      publishNow
    );
    setBusy(false);
    if (!res.ok) {
      pushToast({ tone: "error", title: "Save failed", description: res.error });
      return;
    }
    pushToast({ tone: "success", title: publishNow ? "SEO metadata published" : "SEO draft saved" });
    router.refresh();
  };

  return (
    <div className="space-y-5">
      <PageHeader
        breadcrumbs={[{ label: "Dashboard", href: "/admin" }, { label: "SEO Manager" }]}
        title="Central SEO Manager"
        subtitle="Manage search titles, meta descriptions, social sharing previews, sitemap visibility, and redirects."
      />

      {/* Diagnostic Indicators (no fake SEO scores) */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
        <div className="rounded-[6px] border border-[#E6D4B7] bg-white p-4">
          <p className="font-semibold text-[#232923]">Duplicate Titles</p>
          <p className="mt-1 text-lg font-semibold text-[#263E32]">{duplicateTitles.length}</p>
        </div>
        <div className="rounded-[6px] border border-[#E6D4B7] bg-white p-4">
          <p className="font-semibold text-[#232923]">Duplicate Descriptions</p>
          <p className="mt-1 text-lg font-semibold text-[#263E32]">{duplicateDescriptions.length}</p>
        </div>
        <div className="rounded-[6px] border border-[#E6D4B7] bg-white p-4">
          <p className="font-semibold text-[#232923]">Public Images Missing Alt Text</p>
          <p className="mt-1 text-lg font-semibold text-[#263E32]">{missingAltMediaCount}</p>
        </div>
      </div>

      <TabBar
        tabs={[
          { id: "metadata", label: "Pages & Entities", count: rows.length },
          { id: "sitemap", label: "Sitemap Preview", count: sitemapPaths.length },
          { id: "redirects", label: "URL Redirects", count: redirects.length },
        ]}
        active={tab}
        onChange={setTab}
      />

      {tab === "metadata" && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          <ul className="lg:col-span-5 divide-y divide-[#F8F5EE] rounded-[6px] border border-[#E6D4B7] bg-white overflow-hidden">
            {rows.map((r) => (
              <li key={`${r.entityType}:${r.entityId}`}>
                <button
                  type="button"
                  onClick={() => selectRow(r)}
                  className={`w-full text-left px-4 py-3 hover:bg-[#F8F5EE]/60 transition-colors cursor-pointer ${
                    selected?.entityId === r.entityId && selected?.entityType === r.entityType
                      ? "bg-[#E6D4B7]/30"
                      : ""
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-semibold text-[#232923] truncate">{r.entityLabel}</span>
                    <StatusBadge status={r.status} />
                  </div>
                  <p className="text-[11px] text-[#62685F] truncate mt-0.5">{r.entityPath}</p>
                  {!(r.draftTitle || r.publishedTitle) && (
                    <span className="mt-1 inline-flex items-center gap-1 text-[10px] text-[#9E3A2A]">
                      <AlertTriangle className="h-3 w-3" aria-hidden="true" />
                      Missing SEO title
                    </span>
                  )}
                </button>
              </li>
            ))}
          </ul>

          {selected && (
            <div className="lg:col-span-7">
              <FormSection
                title={selected.entityLabel}
                description={selected.entityPath}
                actions={
                  <div className="flex gap-2">
                    <button type="button" disabled={busy} onClick={() => void handleSave(false)} className={adminSecondaryBtnClass}>
                      <Save className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Save Draft</span>
                    </button>
                    {canPublish && (
                      <button type="button" disabled={busy} onClick={() => void handleSave(true)} className={adminPrimaryBtnClass}>
                        <Send className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Publish</span>
                      </button>
                    )}
                  </div>
                }
              >
                <FormField label="SEO Title" hint={`${draftTitle.length}/60 recommended characters`}>
                  <input value={draftTitle} onChange={(e) => setDraftTitle(e.target.value)} className={adminInputClass} />
                </FormField>
                <FormField label="Meta Description" hint={`${draftDesc.length}/160 recommended characters`}>
                  <textarea rows={3} value={draftDesc} onChange={(e) => setDraftDesc(e.target.value)} className={adminTextareaClass} />
                </FormField>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <FormField label="Open Graph Title (optional)">
                    <input value={draftOgTitle} onChange={(e) => setDraftOgTitle(e.target.value)} className={adminInputClass} />
                  </FormField>
                  <FormField label="Canonical Path Override">
                    <input value={canonicalPath} onChange={(e) => setCanonicalPath(e.target.value)} placeholder={selected.entityPath} className={adminInputClass} />
                  </FormField>
                </div>
                <FormField label="Open Graph Description (optional)">
                  <textarea rows={2} value={draftOgDesc} onChange={(e) => setDraftOgDesc(e.target.value)} className={adminTextareaClass} />
                </FormField>
                <div className="flex flex-wrap items-center gap-4">
                  <button type="button" onClick={() => setPickerOpen(true)} className={adminSecondaryBtnClass}>
                    {ogMediaId ? "Change OG Image" : "Select OG Image"}
                  </button>
                  <label className="inline-flex items-center gap-2 text-xs">
                    <input type="checkbox" checked={noindex} onChange={(e) => setNoindex(e.target.checked)} className="accent-[#263E32]" />
                    Exclude from search indexing (noindex)
                  </label>
                </div>
                <div className="rounded-[6px] border border-[#E6D4B7] bg-[#F8F5EE]/50 p-4 space-y-1">
                  <p className="text-[10px] uppercase tracking-[0.12em] text-[#62685F]">Search Appearance Preview</p>
                  <p className="text-base font-medium text-[#1A0DAB] truncate">{draftTitle || selected.entityLabel}</p>
                  <p className="text-xs text-[#006621]">{canonicalPath || selected.entityPath}</p>
                  <p className="text-xs text-[#4D5156] line-clamp-2">{draftDesc || "Add a meta description for search snippets."}</p>
                </div>
              </FormSection>
            </div>
          )}
        </div>
      )}

      {tab === "sitemap" && (
        <FormSection title="Published Sitemap Routes" description="Draft, archived, and /admin routes are automatically excluded.">
          <ul className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2 text-xs font-mono">
            {sitemapPaths.map((p) => (
              <li key={p} className="rounded-[4px] border border-[#E6D4B7] bg-[#F8F5EE]/50 px-3 py-2 text-[#232923]">
                {p}
              </li>
            ))}
          </ul>
        </FormSection>
      )}

      {tab === "redirects" && (
        <div className="space-y-4">
          {isSuperAdmin && (
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                setBusy(true);
                const r = await createSlugRedirectAction({
                  sourcePath: srcPath.trim(),
                  destinationPath: destPath.trim(),
                  statusCode: 301,
                  isActive: true,
                });
                setBusy(false);
                if (!r.ok) pushToast({ tone: "error", title: "Failed", description: r.error });
                else {
                  setSrcPath("");
                  setDestPath("");
                  pushToast({ tone: "success", title: "Redirect saved" });
                  router.refresh();
                }
              }}
              className="flex flex-col sm:flex-row gap-2"
            >
              <input value={srcPath} onChange={(e) => setSrcPath(e.target.value)} placeholder="/old-path" className={adminInputClass} />
              <input value={destPath} onChange={(e) => setDestPath(e.target.value)} placeholder="/new-path" className={adminInputClass} />
              <button type="submit" disabled={busy} className={adminPrimaryBtnClass}>
                <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Add 301</span>
              </button>
            </form>
          )}
          <div className="overflow-x-auto rounded-[6px] border border-[#E6D4B7] bg-white">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-[#E6D4B7] bg-[#F8F5EE]/60 text-[11px] uppercase tracking-[0.08em] text-[#62685F]">
                  <th className="px-4 py-3">Source</th>
                  <th className="px-4 py-3">Destination</th>
                  <th className="px-4 py-3">Code</th>
                  <th className="px-4 py-3">Status</th>
                  {isSuperAdmin && <th className="px-4 py-3 text-right">Action</th>}
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F8F5EE]">
                {redirects.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="px-4 py-6 text-center text-[#62685F]">
                      No URL redirects configured yet. Slug changes on published properties/rooms create 301 redirects automatically.
                    </td>
                  </tr>
                ) : (
                  redirects.map((rd) => (
                    <tr key={rd.id}>
                      <td className="px-4 py-3 font-mono">{rd.sourcePath}</td>
                      <td className="px-4 py-3 font-mono">{rd.destinationPath}</td>
                      <td className="px-4 py-3">{rd.statusCode}</td>
                      <td className="px-4 py-3"><StatusBadge status={rd.isActive ? "active" : "inactive"} /></td>
                      {isSuperAdmin && (
                        <td className="px-4 py-3 text-right">
                          <button
                            type="button"
                            onClick={async () => {
                              await toggleSlugRedirectAction(rd.id, !rd.isActive);
                              router.refresh();
                            }}
                            className={adminSecondaryBtnClass}
                          >
                            {rd.isActive ? "Disable" : "Enable"}
                          </button>
                        </td>
                      )}
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {properties[0] && (
        <MediaPickerModal
          open={pickerOpen}
          title="Select Social Sharing (OG) Image"
          propertyId={properties[0].id}
          assets={assets}
          selectedIds={ogMediaId ? [ogMediaId] : []}
          onClose={() => setPickerOpen(false)}
          onAssetUploaded={(a) => setAssets((prev) => [a, ...prev])}
          onSelect={(chosen) => {
            if (chosen[0]) setOgMediaId(chosen[0].id);
          }}
        />
      )}
    </div>
  );
}
