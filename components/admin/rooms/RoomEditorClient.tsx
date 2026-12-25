"use client";

import { useMemo, useState } from "react";
import dynamic from "next/dynamic";
import Link from "next/link";
import {
  Save,
  Send,
  Eye,
  ExternalLink,
  Plus,
  Trash2,
  ArrowUp,
  ArrowDown,
  Image as ImageIcon,
  CheckCircle2,
  AlertCircle,
  Archive,
  RotateCcw,
} from "lucide-react";
import type { AdminMediaAssetItem, AdminRoomEditorData } from "@/lib/admin/types";
import { slugify, type RoomDraftInput } from "@/lib/admin/validation";
import { validateRoomForPublish } from "@/lib/admin/draft-helpers";
import {
  saveRoomDraftAction,
  publishRoomAction,
  setRoomLifecycleAction,
} from "@/app/(admin)/admin/rooms/actions";
import { PageHeader } from "@/components/admin/ui/PageHeader";
import { StatusBadge } from "@/components/admin/ui/StatusBadge";
import {
  ErrorBanner,
  FormField,
  FormSection,
  TabBar,
  adminDangerBtnClass,
  adminInputClass,
  adminPrimaryBtnClass,
  adminSecondaryBtnClass,
  adminTextareaClass,
} from "@/components/admin/ui/FormPrimitives";
import { ConfirmDialog } from "@/components/admin/ui/ConfirmDialog";
import { useToast } from "@/components/admin/ui/ToastProvider";
import { buildPublicSiteUrl } from "@/lib/public-url";
import { useUnsavedChanges } from "@/components/admin/ui/useUnsavedChanges";
import { EntityFrenchTranslationsPanel } from "@/components/admin/ui/EntityFrenchTranslationsPanel";

const MediaPickerModal = dynamic(
  () => import("@/components/admin/ui/MediaPickerModal").then((m) => m.MediaPickerModal),
  { ssr: false }
);

type TabId = "general" | "images" | "amenities" | "units" | "seo" | "publishing";

const TABS: ReadonlyArray<{ id: TabId; label: string }> = [
  { id: "general", label: "General" },
  { id: "images", label: "Room Images" },
  { id: "amenities", label: "Room Amenities" },
  { id: "units", label: "Bookable Units" },
  { id: "seo", label: "SEO" },
  { id: "publishing", label: "Publishing" },
];

interface RoomEditorClientProps {
  initialData: AdminRoomEditorData;
  canPublish: boolean;
  canManageUnits: boolean;
}

export function RoomEditorClient({
  initialData,
  canPublish,
  canManageUnits,
}: RoomEditorClientProps) {
  const { pushToast } = useToast();

  const [tab, setTab] = useState<TabId>("general");
  const [draft, setDraft] = useState<RoomDraftInput>(initialData.draft);
  const [mediaAssets, setMediaAssets] = useState<AdminMediaAssetItem[]>(
    initialData.mediaLibrary
  );
  const [revisionVersion, setRevisionVersion] = useState(initialData.revisionVersion);
  const [hasUnpublished, setHasUnpublished] = useState(initialData.hasUnpublishedChanges);
  const [isDirty, setIsDirty] = useState(false);
  const [saving, setSaving] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [pickerTarget, setPickerTarget] = useState<"hero" | "gallery" | "seoOg" | null>(null);
  const [confirmAction, setConfirmAction] = useState<"publish" | "archive" | "restore" | null>(null);

  useUnsavedChanges(isDirty);

  const mediaById = useMemo(
    () => new Map(mediaAssets.map((m) => [m.id, m])),
    [mediaAssets]
  );

  const checklist = useMemo(() => validateRoomForPublish(draft), [draft]);
  const hasBlockingErrors = checklist.some((c) => c.blocking && !c.passed);

  const patchDraft = <K extends keyof RoomDraftInput>(
    key: K,
    value: RoomDraftInput[K]
  ) => {
    setDraft((prev) => ({ ...prev, [key]: value }));
    setIsDirty(true);
  };

  const handleSave = async (): Promise<boolean> => {
    setError(null);
    setFieldErrors({});
    setSaving(true);
    const res = await saveRoomDraftAction(initialData.id, draft, revisionVersion);
    setSaving(false);

    if (!res.ok) {
      setError(res.error ?? "Save failed.");
      setFieldErrors(res.fieldErrors ?? {});
      pushToast({ tone: "error", title: "Save failed", description: res.error });
      return false;
    }

    if (res.data?.revisionVersion) setRevisionVersion(res.data.revisionVersion);
    setHasUnpublished(true);
    setIsDirty(false);
    pushToast({ tone: "success", title: "Accommodation draft saved" });
    return true;
  };

  const handlePublish = async () => {
    setConfirmAction(null);
    if (isDirty) {
      const ok = await handleSave();
      if (!ok) return;
    }
    setBusy(true);
    const res = await publishRoomAction(initialData.id);
    setBusy(false);

    if (!res.ok) {
      setError(res.error ?? "Publish failed.");
      pushToast({ tone: "error", title: "Publish failed", description: res.error });
      return;
    }

    setHasUnpublished(false);
    setIsDirty(false);
    pushToast({ tone: "success", title: "Accommodation published" });
  };

  const handleLifecycle = async (action: "archive" | "restore") => {
    setConfirmAction(null);
    setBusy(true);
    const res = await setRoomLifecycleAction(
      initialData.id,
      action === "archive" ? "archived" : "draft"
    );
    setBusy(false);

    if (!res.ok) {
      setError(res.error ?? "Action failed.");
      pushToast({ tone: "error", title: "Action failed", description: res.error });
      return;
    }

    pushToast({
      tone: "success",
      title: action === "archive" ? "Accommodation archived" : "Accommodation restored",
    });
  };

  const moveImage = (index: number, delta: number) => {
    const nextIdx = index + delta;
    if (nextIdx < 0 || nextIdx >= draft.gallery.length) return;
    const copy = [...draft.gallery];
    const [moved] = copy.splice(index, 1);
    copy.splice(nextIdx, 0, moved);
    patchDraft(
      "gallery",
      copy.map((item, i) => ({ ...item, sortOrder: i }))
    );
  };

  const heroAsset = draft.heroMediaId ? mediaById.get(draft.heroMediaId) : null;

  return (
    <div className="space-y-5">
      <PageHeader
        breadcrumbs={[
          { label: "Dashboard", href: "/admin" },
          { label: "Accommodation", href: "/admin/rooms" },
          { label: draft.name || "Edit Accommodation" },
        ]}
        title={draft.name || "Untitled Accommodation"}
        subtitle={`${initialData.propertyName} · /properties/${initialData.propertySlug}/rooms/${initialData.liveSlug}`}
        badge={
          <div className="flex items-center gap-1.5">
            <StatusBadge status={initialData.status} />
            {hasUnpublished && initialData.status === "published" && (
              <StatusBadge status="unpublished_changes" />
            )}
          </div>
        }
        actions={
          <>
            <Link
              href={`/admin/rooms/${initialData.id}/preview`}
              className={adminSecondaryBtnClass}
            >
              <Eye className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Preview Draft</span>
            </Link>
            {initialData.status === "published" &&
              initialData.propertyStatus === "published" && (
                <a
                  href={buildPublicSiteUrl(
                    `/properties/${initialData.propertySlug}/rooms/${initialData.liveSlug}`
                  )}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={adminSecondaryBtnClass}
                >
                  <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>View Live</span>
                </a>
              )}
            <button
              type="button"
              disabled={saving || busy}
              onClick={() => void handleSave()}
              className={adminSecondaryBtnClass}
            >
              <Save className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{saving ? "Saving…" : "Save Draft"}</span>
            </button>
            {canPublish && (
              <button
                type="button"
                disabled={saving || busy || hasBlockingErrors}
                onClick={() => setConfirmAction("publish")}
                className={adminPrimaryBtnClass}
              >
                <Send className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{busy ? "Publishing…" : "Publish"}</span>
              </button>
            )}
          </>
        }
      />

      {error && <ErrorBanner message={error} />}

      <TabBar tabs={TABS} active={tab} onChange={setTab} />

      {tab === "general" && (
        <FormSection title="General Information">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <FormField label="Property">
              <input value={initialData.propertyName} disabled className={adminInputClass} />
            </FormField>
            <FormField label="Category Label" htmlFor="re-label">
              <input
                id="re-label"
                value={draft.categoryLabel ?? ""}
                onChange={(e) => patchDraft("categoryLabel", e.target.value || null)}
                className={adminInputClass}
              />
            </FormField>
            <FormField label="Accommodation Name" htmlFor="re-name" required error={fieldErrors.name}>
              <input
                id="re-name"
                value={draft.name}
                onChange={(e) => patchDraft("name", e.target.value)}
                className={adminInputClass}
              />
            </FormField>
            <FormField label="URL Slug" htmlFor="re-slug" required error={fieldErrors.slug}>
              <input
                id="re-slug"
                value={draft.slug}
                onChange={(e) => patchDraft("slug", slugify(e.target.value))}
                className={adminInputClass}
              />
            </FormField>
            <FormField label="Maximum Guests" htmlFor="re-guests" required error={fieldErrors.maxGuests}>
              <input
                id="re-guests"
                type="number"
                min={1}
                max={30}
                value={draft.maxGuests}
                onChange={(e) => patchDraft("maxGuests", Number(e.target.value))}
                className={adminInputClass}
              />
            </FormField>
            <FormField label="Bed Configuration" htmlFor="re-beds">
              <input
                id="re-beds"
                value={draft.bedConfiguration ?? ""}
                onChange={(e) => patchDraft("bedConfiguration", e.target.value || null)}
                className={adminInputClass}
              />
            </FormField>
            <div className="grid grid-cols-2 gap-2">
              <FormField label="Max Adults" htmlFor="re-adults" error={fieldErrors.maxAdults}>
                <input
                  id="re-adults"
                  type="number"
                  min={1}
                  value={draft.maxAdults ?? ""}
                  onChange={(e) =>
                    patchDraft("maxAdults", e.target.value === "" ? null : Number(e.target.value))
                  }
                  className={adminInputClass}
                />
              </FormField>
              <FormField label="Max Children" htmlFor="re-children" error={fieldErrors.maxChildren}>
                <input
                  id="re-children"
                  type="number"
                  min={0}
                  value={draft.maxChildren ?? ""}
                  onChange={(e) =>
                    patchDraft("maxChildren", e.target.value === "" ? null : Number(e.target.value))
                  }
                  className={adminInputClass}
                />
              </FormField>
            </div>
            <div className="grid grid-cols-3 gap-2">
              <FormField label="Bedrooms" htmlFor="re-br">
                <input
                  id="re-br"
                  type="number"
                  min={0}
                  value={draft.bedroomCount ?? ""}
                  onChange={(e) =>
                    patchDraft("bedroomCount", e.target.value === "" ? null : Number(e.target.value))
                  }
                  className={adminInputClass}
                />
              </FormField>
              <FormField label="Bathrooms" htmlFor="re-ba">
                <input
                  id="re-ba"
                  type="number"
                  min={0}
                  step="0.5"
                  value={draft.bathroomCount ?? ""}
                  onChange={(e) =>
                    patchDraft("bathroomCount", e.target.value === "" ? null : Number(e.target.value))
                  }
                  className={adminInputClass}
                />
              </FormField>
              <FormField label="Area (m²)" htmlFor="re-sqm">
                <input
                  id="re-sqm"
                  type="number"
                  min={1}
                  step="any"
                  value={draft.sizeSqm ?? ""}
                  onChange={(e) =>
                    patchDraft("sizeSqm", e.target.value === "" ? null : Number(e.target.value))
                  }
                  className={adminInputClass}
                />
              </FormField>
            </div>
          </div>

          <FormField label="Short Description" htmlFor="re-short">
            <textarea
              id="re-short"
              rows={2}
              value={draft.shortDescription ?? ""}
              onChange={(e) => patchDraft("shortDescription", e.target.value || null)}
              className={adminTextareaClass}
            />
          </FormField>
          <FormField label="Detailed Description" htmlFor="re-full">
            <textarea
              id="re-full"
              rows={4}
              value={draft.fullDescription ?? ""}
              onChange={(e) => patchDraft("fullDescription", e.target.value || null)}
              className={adminTextareaClass}
            />
          </FormField>

          <EntityFrenchTranslationsPanel
            entityType="room_category"
            entityId={initialData.id}
            title="Accommodation French Translations (FR)"
            canPublish={canPublish}
            fields={[
              {
                fieldName: "short_description",
                label: "Short Description",
                enValue: draft.shortDescription ?? "",
                multiline: true,
              },
              {
                fieldName: "full_description",
                label: "Detailed Description",
                enValue: draft.fullDescription ?? "",
                multiline: true,
              },
              {
                fieldName: "bed_configuration",
                label: "Bed Configuration",
                enValue: draft.bedConfiguration ?? "",
              },
            ]}
          />
        </FormSection>
      )}

      {tab === "images" && (
        <div className="space-y-5">
          <FormSection title="Featured Room Photograph">
            <div className="max-w-sm space-y-3">
              <div className="aspect-[16/10] w-full overflow-hidden rounded-[6px] border border-[#E6D4B7] bg-[#F8F5EE]">
                {heroAsset?.previewUrl ? (
                  <img
                    src={heroAsset.previewUrl}
                    alt={heroAsset.altText || draft.name}
                    loading="lazy"
                    decoding="async"
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <div className="flex h-full flex-col items-center justify-center text-[#62685F] text-xs gap-1">
                    <ImageIcon className="h-6 w-6 opacity-40" aria-hidden="true" />
                    <span>No featured image selected</span>
                  </div>
                )}
              </div>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => setPickerTarget("hero")}
                  className={adminSecondaryBtnClass}
                >
                  {heroAsset ? "Replace" : "Choose or Upload"}
                </button>
                {heroAsset && (
                  <button
                    type="button"
                    onClick={() => patchDraft("heroMediaId", null)}
                    className={adminDangerBtnClass}
                  >
                    Remove Association
                  </button>
                )}
              </div>
            </div>
          </FormSection>

          <FormSection
            title="Additional Room Images"
            actions={
              <button
                type="button"
                onClick={() => setPickerTarget("gallery")}
                className={adminPrimaryBtnClass}
              >
                <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Add Images</span>
              </button>
            }
          >
            {draft.gallery.length === 0 ? (
              <p className="text-xs text-[#62685F]">No additional room photographs added.</p>
            ) : (
              <ul className="space-y-3">
                {draft.gallery.map((item, idx) => {
                  const asset = mediaById.get(item.mediaAssetId);
                  return (
                    <li
                      key={`${item.mediaAssetId}-${idx}`}
                      className="flex flex-col sm:flex-row gap-3 rounded-[6px] border border-[#E6D4B7] p-3"
                    >
                      <div className="h-20 w-32 rounded-[4px] bg-[#F8F5EE] overflow-hidden shrink-0">
                        {asset?.previewUrl ? (
                          <img
                            src={asset.previewUrl}
                            alt={item.altText || asset.altText || ""}
                            loading="lazy"
                            decoding="async"
                            className="h-full w-full object-cover"
                          />
                        ) : null}
                      </div>
                      <div className="flex-1 grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                        <FormField label="Alt text">
                          <input
                            value={item.altText}
                            onChange={(e) => {
                              const copy = [...draft.gallery];
                              copy[idx] = { ...item, altText: e.target.value };
                              patchDraft("gallery", copy);
                            }}
                            className={adminInputClass}
                          />
                        </FormField>
                        <FormField label="Caption">
                          <input
                            value={item.caption ?? ""}
                            onChange={(e) => {
                              const copy = [...draft.gallery];
                              copy[idx] = { ...item, caption: e.target.value || null };
                              patchDraft("gallery", copy);
                            }}
                            className={adminInputClass}
                          />
                        </FormField>
                      </div>
                      <div className="flex sm:flex-col items-center justify-end gap-1">
                        <button
                          type="button"
                          disabled={idx === 0}
                          onClick={() => moveImage(idx, -1)}
                          aria-label="Move image up"
                          className="p-1.5 text-[#263E32] hover:bg-[#F8F5EE] rounded disabled:opacity-30 cursor-pointer"
                        >
                          <ArrowUp className="h-4 w-4" aria-hidden="true" />
                        </button>
                        <button
                          type="button"
                          disabled={idx === draft.gallery.length - 1}
                          onClick={() => moveImage(idx, 1)}
                          aria-label="Move image down"
                          className="p-1.5 text-[#263E32] hover:bg-[#F8F5EE] rounded disabled:opacity-30 cursor-pointer"
                        >
                          <ArrowDown className="h-4 w-4" aria-hidden="true" />
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            patchDraft(
                              "gallery",
                              draft.gallery
                                .filter((_, i) => i !== idx)
                                .map((g, i) => ({ ...g, sortOrder: i }))
                            )
                          }
                          aria-label="Remove image"
                          className="p-1.5 text-[#9E3A2A] hover:bg-[#9E3A2A]/10 rounded cursor-pointer"
                        >
                          <Trash2 className="h-4 w-4" aria-hidden="true" />
                        </button>
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}
          </FormSection>
        </div>
      )}

      {tab === "amenities" && (
        <FormSection
          title="Room Amenities"
          description="Select amenities available inside this accommodation category."
        >
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2">
            {initialData.amenities.map((a) => {
              const checked = draft.amenityIds.includes(a.id);
              return (
                <label
                  key={a.id}
                  className={`flex items-center justify-between gap-2 rounded-[4px] border px-3 py-2 text-xs cursor-pointer ${
                    checked
                      ? "border-[#263E32] bg-[#263E32]/[0.06] text-[#232923] font-medium"
                      : "border-[#E6D4B7] bg-white text-[#62685F]"
                  }`}
                >
                  <span className="flex items-center gap-2 min-w-0">
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() =>
                        patchDraft(
                          "amenityIds",
                          checked
                            ? draft.amenityIds.filter((id) => id !== a.id)
                            : [...draft.amenityIds, a.id]
                        )
                      }
                      className="accent-[#263E32]"
                    />
                    <span className="truncate">{a.name}</span>
                  </span>
                  <span className="text-[10px] uppercase text-[#62685F] shrink-0">
                    {a.scope}
                  </span>
                </label>
              );
            })}
          </div>
        </FormSection>
      )}

      {tab === "units" && (
        <FormSection
          title="Physical Bookable Units"
          description="Physical units are distinct from categories. Only add verified real-world inventory."
          actions={
            canManageUnits ? (
              <Link
                href={`/admin/units/new?propertyId=${initialData.propertyId}&roomCategoryId=${initialData.id}`}
                className={adminPrimaryBtnClass}
              >
                <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Add Unit</span>
              </Link>
            ) : undefined
          }
        >
          {initialData.units.length === 0 ? (
            <p className="text-xs text-[#62685F]">
              No physical units configured yet for this accommodation category.
            </p>
          ) : (
            <ul className="divide-y divide-[#F8F5EE] rounded-[6px] border border-[#E6D4B7]">
              {initialData.units.map((u) => (
                <li key={u.id} className="flex items-center justify-between gap-3 p-3.5 text-xs">
                  <div>
                    <p className="font-semibold text-[#232923]">
                      {u.unitName} ({u.unitCode})
                    </p>
                    <p className="text-[#62685F]">
                      Smoobu mapping: {u.externalMappingStatus === "mapped" ? "Mapped" : "Not mapped"}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <StatusBadge status={u.isActive ? "active" : "inactive"} />
                    {canManageUnits && (
                      <Link href={`/admin/units/${u.id}`} className={adminSecondaryBtnClass}>
                        Manage
                      </Link>
                    )}
                  </div>
                </li>
              ))}
            </ul>
          )}
        </FormSection>
      )}

      {tab === "seo" && (
        <FormSection title="Accommodation SEO">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <FormField label="SEO Title" htmlFor="rseo-title">
              <input
                id="rseo-title"
                value={draft.seo.title ?? ""}
                onChange={(e) =>
                  patchDraft("seo", { ...draft.seo, title: e.target.value || null })
                }
                className={adminInputClass}
              />
            </FormField>
            <FormField label="Canonical Path" htmlFor="rseo-canon" error={fieldErrors["seo.canonicalPath"]}>
              <input
                id="rseo-canon"
                value={draft.seo.canonicalPath ?? ""}
                onChange={(e) =>
                  patchDraft("seo", { ...draft.seo, canonicalPath: e.target.value || null })
                }
                placeholder={`/properties/${initialData.propertySlug}/rooms/${draft.slug}`}
                className={adminInputClass}
              />
            </FormField>
          </div>
          <FormField label="Meta Description" htmlFor="rseo-desc">
            <textarea
              id="rseo-desc"
              rows={3}
              value={draft.seo.description ?? ""}
              onChange={(e) =>
                patchDraft("seo", { ...draft.seo, description: e.target.value || null })
              }
              className={adminTextareaClass}
            />
          </FormField>
          <div className="flex flex-wrap items-center gap-4">
            <button
              type="button"
              onClick={() => setPickerTarget("seoOg")}
              className={adminSecondaryBtnClass}
            >
              Select Social Image
            </button>
            <label className="inline-flex items-center gap-2 text-xs text-[#232923]">
              <input
                type="checkbox"
                checked={draft.seo.noindex}
                onChange={(e) =>
                  patchDraft("seo", { ...draft.seo, noindex: e.target.checked })
                }
                className="accent-[#263E32]"
              />
              Exclude from search indexing (noindex)
            </label>
          </div>
        </FormSection>
      )}

      {tab === "publishing" && (
        <FormSection title="Publication & Lifecycle">
          <ul className="space-y-2 mb-4">
            {checklist.map((item) => (
              <li key={item.key} className="flex items-start gap-2 text-xs">
                {item.passed ? (
                  <CheckCircle2 className="h-4 w-4 text-[#263E32] shrink-0 mt-0.5" aria-hidden="true" />
                ) : (
                  <AlertCircle
                    className={`h-4 w-4 shrink-0 mt-0.5 ${
                      item.blocking ? "text-[#9E3A2A]" : "text-[#B87D3B]"
                    }`}
                    aria-hidden="true"
                  />
                )}
                <span>{item.label}</span>
              </li>
            ))}
          </ul>

          <div className="flex flex-wrap gap-2 pt-3 border-t border-[#F8F5EE]">
            {canPublish && initialData.status !== "archived" && (
              <button
                type="button"
                onClick={() => setConfirmAction("archive")}
                className={adminDangerBtnClass}
              >
                <Archive className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Archive Accommodation</span>
              </button>
            )}
            {canPublish && initialData.status === "archived" && (
              <button
                type="button"
                onClick={() => setConfirmAction("restore")}
                className={adminSecondaryBtnClass}
              >
                <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Restore to Draft</span>
              </button>
            )}
          </div>
        </FormSection>
      )}

      <MediaPickerModal
        open={Boolean(pickerTarget)}
        title={
          pickerTarget === "hero"
            ? "Select Room Featured Image"
            : pickerTarget === "gallery"
              ? "Add Room Images"
              : "Select Social Sharing Image"
        }
        propertyId={initialData.propertyId}
        roomCategoryId={initialData.id}
        assets={mediaAssets}
        multiple={pickerTarget === "gallery"}
        selectedIds={
          pickerTarget === "hero" && draft.heroMediaId
            ? [draft.heroMediaId]
            : pickerTarget === "seoOg" && draft.seo.ogMediaId
              ? [draft.seo.ogMediaId]
              : pickerTarget === "gallery"
                ? draft.gallery.map((g) => g.mediaAssetId)
                : []
        }
        onClose={() => setPickerTarget(null)}
        onAssetUploaded={(asset) => setMediaAssets((prev) => [asset, ...prev])}
        onSelect={(chosen) => {
          if (pickerTarget === "hero" && chosen[0]) {
            patchDraft("heroMediaId", chosen[0].id);
          } else if (pickerTarget === "seoOg" && chosen[0]) {
            patchDraft("seo", { ...draft.seo, ogMediaId: chosen[0].id });
          } else if (pickerTarget === "gallery") {
            const existingMap = new Map(draft.gallery.map((g) => [g.mediaAssetId, g]));
            patchDraft(
              "gallery",
              chosen.map((asset, i) => {
                const prev = existingMap.get(asset.id);
                return (
                  prev ?? {
                    mediaAssetId: asset.id,
                    galleryCategoryId: null,
                    caption: asset.caption,
                    altText: asset.altText,
                    isFeatured: false,
                    sortOrder: i,
                  }
                );
              })
            );
          }
        }}
      />

      <ConfirmDialog
        open={Boolean(confirmAction)}
        title={
          confirmAction === "publish"
            ? "Publish accommodation changes?"
            : confirmAction === "archive"
              ? "Archive this accommodation?"
              : "Restore accommodation to draft?"
        }
        description={
          confirmAction === "publish"
            ? "Updates and any newly attached draft images will become live on the public website."
            : confirmAction === "archive"
              ? "Removes this room from public pages while keeping physical unit records intact."
              : "Returns this room to draft status."
        }
        tone={confirmAction === "archive" ? "danger" : "default"}
        confirmLabel={
          confirmAction === "publish"
            ? "Publish"
            : confirmAction === "archive"
              ? "Archive"
              : "Restore"
        }
        busy={busy}
        onConfirm={() => {
          if (confirmAction === "publish") void handlePublish();
          else if (confirmAction) void handleLifecycle(confirmAction);
        }}
        onCancel={() => setConfirmAction(null)}
      />
    </div>
  );
}
