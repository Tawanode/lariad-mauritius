"use client";

import { useMemo, useState } from "react";
import dynamic from "next/dynamic";
import Link from "next/link";
import { useRouter } from "next/navigation";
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
  EyeOff,
} from "lucide-react";
import type { AdminMediaAssetItem, AdminPropertyEditorData } from "@/lib/admin/types";
import { slugify, type PropertyDraftInput } from "@/lib/admin/validation";
import { validatePropertyForPublish } from "@/lib/admin/draft-helpers";
import {
  savePropertyDraftAction,
  publishPropertyAction,
  setPropertyLifecycleAction,
  deletePropertyAction,
} from "@/app/(admin)/admin/properties/actions";
import {
  reorderRoomsAction,
  setRoomLifecycleAction,
} from "@/app/(admin)/admin/rooms/actions";
import { PageHeader } from "@/components/admin/ui/PageHeader";
import { StatusBadge } from "@/components/admin/ui/StatusBadge";
import {
  FormField,
  FormSection,
  TabBar,
  ErrorBanner,
  adminDangerBtnClass,
  adminInputClass,
  adminPrimaryBtnClass,
  adminSecondaryBtnClass,
  adminSelectClass,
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

type TabId =
  | "general"
  | "location"
  | "media"
  | "accommodation"
  | "amenities"
  | "contact"
  | "policies"
  | "experiences"
  | "booking"
  | "seo"
  | "publishing";

const TABS: ReadonlyArray<{ id: TabId; label: string }> = [
  { id: "general", label: "General" },
  { id: "location", label: "Location" },
  { id: "media", label: "Media" },
  { id: "accommodation", label: "Accommodation" },
  { id: "amenities", label: "Amenities" },
  { id: "contact", label: "Contact" },
  { id: "policies", label: "Policies" },
  { id: "experiences", label: "Experiences" },
  { id: "booking", label: "Booking" },
  { id: "seo", label: "SEO" },
  { id: "publishing", label: "Publishing" },
];

interface PropertyEditorClientProps {
  initialData: AdminPropertyEditorData;
  isSuperAdmin: boolean;
  canPublish: boolean;
  canDelete: boolean;
  canManageRooms: boolean;
}

export function PropertyEditorClient({
  initialData,
  isSuperAdmin,
  canPublish,
  canDelete,
  canManageRooms,
}: PropertyEditorClientProps) {
  const router = useRouter();
  const { pushToast } = useToast();

  const [tab, setTab] = useState<TabId>("general");
  const [draft, setDraft] = useState<PropertyDraftInput>(initialData.draft);
  const [mediaAssets, setMediaAssets] = useState<AdminMediaAssetItem[]>(
    initialData.mediaLibrary
  );
  const [rooms, setRooms] = useState(initialData.rooms);
  const [revisionVersion, setRevisionVersion] = useState(
    initialData.revisionVersion
  );
  const [hasUnpublished, setHasUnpublished] = useState(
    initialData.hasUnpublishedChanges
  );
  const [isDirty, setIsDirty] = useState(false);
  const [saving, setSaving] = useState(false);
  const [publishing, setPublishing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [confirmAction, setConfirmAction] = useState<
    "publish" | "unpublish" | "archive" | "restore" | "delete" | null
  >(null);

  const [pickerTarget, setPickerTarget] = useState<
    "hero" | "og" | "gallery" | "seoOg" | null
  >(null);

  useUnsavedChanges(isDirty);

  const mediaById = useMemo(
    () => new Map(mediaAssets.map((m) => [m.id, m])),
    [mediaAssets]
  );

  const amenitiesByCategory = useMemo(() => {
    const groups = new Map<string, typeof initialData.amenities>();
    for (const a of initialData.amenities) {
      const list = groups.get(a.category) ?? [];
      list.push(a);
      groups.set(a.category, list);
    }
    return Array.from(groups.entries());
  }, [initialData]);

  const checklist = useMemo(() => validatePropertyForPublish(draft), [draft]);
  const hasBlockingErrors = checklist.some((c) => c.blocking && !c.passed);

  const patchDraft = <K extends keyof PropertyDraftInput>(
    key: K,
    value: PropertyDraftInput[K]
  ) => {
    setDraft((prev) => ({ ...prev, [key]: value }));
    setIsDirty(true);
  };

  const handleSaveDraft = async (): Promise<boolean> => {
    setError(null);
    setFieldErrors({});
    setSaving(true);
    const res = await savePropertyDraftAction(
      initialData.id,
      draft,
      revisionVersion
    );
    setSaving(false);

    if (!res.ok) {
      setError(res.error ?? "Could not save draft.");
      setFieldErrors(res.fieldErrors ?? {});
      pushToast({ tone: "error", title: "Save failed", description: res.error });
      return false;
    }

    if (res.data?.revisionVersion) setRevisionVersion(res.data.revisionVersion);
    setHasUnpublished(true);
    setIsDirty(false);
    pushToast({
      tone: "success",
      title: "Draft saved",
      description:
        initialData.status === "published"
          ? "Live public content remains unchanged until you publish."
          : "Your draft changes have been saved.",
    });
    return true;
  };

  const handlePublish = async () => {
    setConfirmAction(null);
    if (isDirty) {
      const saved = await handleSaveDraft();
      if (!saved) return;
    }
    setPublishing(true);
    const res = await publishPropertyAction(initialData.id);
    setPublishing(false);

    if (!res.ok) {
      setError(res.error ?? "Failed to publish property.");
      pushToast({ tone: "error", title: "Publish failed", description: res.error });
      return;
    }

    setHasUnpublished(false);
    setIsDirty(false);
    pushToast({
      tone: "success",
      title: "Property published",
      description: "Updates are now live on the public website.",
    });
  };

  const handleLifecycle = async (action: "unpublish" | "archive" | "restore" | "delete") => {
    setConfirmAction(null);
    setPublishing(true);
    const res =
      action === "delete"
        ? await deletePropertyAction(initialData.id)
        : await setPropertyLifecycleAction(
            initialData.id,
            action === "archive" ? "archived" : "draft"
          );
    setPublishing(false);

    if (!res.ok) {
      setError(res.error ?? "Action failed.");
      pushToast({ tone: "error", title: "Action failed", description: res.error });
      return;
    }

    if (action === "delete") {
      pushToast({ tone: "success", title: "Property deleted" });
      router.push("/admin/properties");
      return;
    }

    pushToast({
      tone: "success",
      title:
        action === "archive"
          ? "Property archived"
          : action === "restore"
            ? "Property restored to draft"
            : "Property unpublished",
    });
  };

  const moveGalleryItem = (index: number, delta: number) => {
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

  const moveRoom = async (index: number, delta: number) => {
    const nextIdx = index + delta;
    if (nextIdx < 0 || nextIdx >= rooms.length) return;
    const copy = [...rooms];
    const [moved] = copy.splice(index, 1);
    copy.splice(nextIdx, 0, moved);
    setRooms(copy);
    const res = await reorderRoomsAction(
      initialData.id,
      copy.map((r) => r.id)
    );
    if (!res.ok) {
      pushToast({ tone: "error", title: "Reorder failed", description: res.error });
    } else {
      pushToast({ tone: "success", title: "Room order updated" });
    }
  };

  const heroAsset = draft.heroMediaId ? mediaById.get(draft.heroMediaId) : null;
  const ogAsset = draft.ogMediaId ? mediaById.get(draft.ogMediaId) : null;
  const seoOgAsset = draft.seo.ogMediaId ? mediaById.get(draft.seo.ogMediaId) : ogAsset;

  return (
    <div className="space-y-5">
      <PageHeader
        breadcrumbs={[
          { label: "Dashboard", href: "/admin" },
          { label: "Properties", href: "/admin/properties" },
          { label: draft.name || "Property Editor" },
        ]}
        title={draft.name || "Untitled Property"}
        subtitle={`/properties/${initialData.liveSlug}${
          isDirty ? " · Unsaved changes" : ""
        }`}
        badge={
          <div className="flex items-center gap-1.5">
            <StatusBadge status={initialData.status} />
            {initialData.isPrimary && <StatusBadge status="primary" />}
            {hasUnpublished && initialData.status === "published" && (
              <StatusBadge status="unpublished_changes" />
            )}
          </div>
        }
        actions={
          <>
            <Link
              href={`/admin/properties/${initialData.id}/preview`}
              className={adminSecondaryBtnClass}
            >
              <Eye className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Preview Draft</span>
            </Link>
            {initialData.status === "published" && (
              <a
                href={buildPublicSiteUrl(`/properties/${initialData.liveSlug}`)}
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
              disabled={saving || publishing}
              onClick={() => void handleSaveDraft()}
              className={adminSecondaryBtnClass}
            >
              <Save className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{saving ? "Saving…" : "Save Draft"}</span>
            </button>
            {canPublish && (
              <button
                type="button"
                disabled={saving || publishing || hasBlockingErrors}
                onClick={() => setConfirmAction("publish")}
                className={adminPrimaryBtnClass}
              >
                <Send className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{publishing ? "Publishing…" : "Publish Changes"}</span>
              </button>
            )}
          </>
        }
      />

      {error && <ErrorBanner message={error} />}

      {initialData.status === "published" && (hasUnpublished || isDirty) && (
        <div className="rounded-[6px] border border-[#B87D3B]/35 bg-[#B87D3B]/[0.07] px-4 py-2.5 text-xs text-[#6B4214]">
          Draft edits are isolated from the live website. Guests continue seeing the last published version until you click{" "}
          <strong>Publish Changes</strong>.
        </div>
      )}

      <TabBar
        tabs={TABS}
        active={tab}
        onChange={setTab}
      />

      {/* GENERAL TAB */}
      {tab === "general" && (
        <FormSection
          title="General Information"
          description="Core property identity, locale defaults, and descriptions."
        >
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <FormField label="Property Name" htmlFor="p-name" required error={fieldErrors.name}>
              <input
                id="p-name"
                value={draft.name}
                onChange={(e) => patchDraft("name", e.target.value)}
                className={adminInputClass}
              />
            </FormField>
            <FormField
              label="URL Slug"
              htmlFor="p-slug"
              required
              hint="Changing a published slug automatically creates a 301 redirect."
              error={fieldErrors.slug}
            >
              <input
                id="p-slug"
                value={draft.slug}
                onChange={(e) => patchDraft("slug", slugify(e.target.value))}
                className={adminInputClass}
              />
            </FormField>
            <FormField label="Legal Business Name" htmlFor="p-legal">
              <input
                id="p-legal"
                value={draft.legalName ?? ""}
                onChange={(e) => patchDraft("legalName", e.target.value || null)}
                className={adminInputClass}
              />
            </FormField>
            <FormField label="Licence Number" htmlFor="p-licence">
              <input
                id="p-licence"
                value={draft.licenceNumber ?? ""}
                onChange={(e) => patchDraft("licenceNumber", e.target.value || null)}
                className={adminInputClass}
              />
            </FormField>
            <FormField label="Property Classification" htmlFor="p-class">
              <input
                id="p-class"
                value={draft.propertyClassification ?? ""}
                onChange={(e) =>
                  patchDraft("propertyClassification", e.target.value || null)
                }
                placeholder="e.g., Self-Catering Holiday Apartments"
                className={adminInputClass}
              />
            </FormField>
            <div className="grid grid-cols-3 gap-2">
              <FormField label="Currency" htmlFor="p-curr">
                <input
                  id="p-curr"
                  maxLength={3}
                  value={draft.currency}
                  onChange={(e) => patchDraft("currency", e.target.value.toUpperCase())}
                  className={adminInputClass}
                />
              </FormField>
              <FormField label="Locale" htmlFor="p-loc">
                <select
                  id="p-loc"
                  value={draft.defaultLocale}
                  onChange={(e) => patchDraft("defaultLocale", e.target.value as "en" | "fr")}
                  className={adminSelectClass}
                >
                  <option value="en">EN</option>
                  <option value="fr">FR</option>
                </select>
              </FormField>
              <FormField label="Timezone" htmlFor="p-tz">
                <input
                  id="p-tz"
                  value={draft.timezone}
                  onChange={(e) => patchDraft("timezone", e.target.value)}
                  className={adminInputClass}
                />
              </FormField>
            </div>
          </div>

          <FormField label="Short Description" htmlFor="p-short">
            <textarea
              id="p-short"
              rows={2}
              value={draft.shortDescription ?? ""}
              onChange={(e) => patchDraft("shortDescription", e.target.value || null)}
              className={adminTextareaClass}
            />
          </FormField>

          <FormField label="Detailed Description" htmlFor="p-full">
            <textarea
              id="p-full"
              rows={5}
              value={draft.fullDescription ?? ""}
              onChange={(e) => patchDraft("fullDescription", e.target.value || null)}
              className={adminTextareaClass}
            />
          </FormField>

          <EntityFrenchTranslationsPanel
            entityType="property"
            entityId={initialData.id}
            title="Property French Translations (FR)"
            canPublish={canPublish}
            fields={[
              {
                fieldName: "property_classification",
                label: "Property Classification",
                enValue: draft.propertyClassification ?? "",
              },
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
            ]}
          />

          <div className="flex flex-wrap items-center gap-6 pt-2">
            <div className="space-y-1">
              <p className="text-xs font-semibold text-[#232923]">Available Languages</p>
              <div className="flex gap-4">
                {(["en", "fr"] as const).map((lang) => (
                  <label key={lang} className="inline-flex items-center gap-1.5 text-xs">
                    <input
                      type="checkbox"
                      checked={draft.languages.includes(lang)}
                      onChange={(e) => {
                        const next = e.target.checked
                          ? Array.from(new Set([...draft.languages, lang]))
                          : draft.languages.filter((l) => l !== lang);
                        if (next.length > 0) patchDraft("languages", next);
                      }}
                      className="accent-[#263E32]"
                    />
                    {lang === "en" ? "English" : "French"}
                  </label>
                ))}
              </div>
            </div>

            {isSuperAdmin && (
              <label className="inline-flex items-center gap-2 text-xs font-medium text-[#232923] cursor-pointer">
                <input
                  type="checkbox"
                  checked={draft.isPrimary}
                  onChange={(e) => patchDraft("isPrimary", e.target.checked)}
                  className="accent-[#263E32]"
                />
                Set as Primary / Flagship Property
              </label>
            )}
          </div>
        </FormSection>
      )}

      {/* LOCATION TAB */}
      {tab === "location" && (
        <FormSection
          title="Location & Map"
          description="Only enter verified coordinates and HTTPS Google Maps URLs."
        >
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <FormField label="Street Address" htmlFor="loc-addr">
              <input
                id="loc-addr"
                value={draft.addressLine ?? ""}
                onChange={(e) => patchDraft("addressLine", e.target.value || null)}
                className={adminInputClass}
              />
            </FormField>
            <FormField label="Island" htmlFor="loc-island">
              <input
                id="loc-island"
                value={draft.island ?? ""}
                onChange={(e) => patchDraft("island", e.target.value || null)}
                className={adminInputClass}
              />
            </FormField>
            <FormField label="City / Commune" htmlFor="loc-city">
              <input
                id="loc-city"
                value={draft.city ?? ""}
                onChange={(e) => patchDraft("city", e.target.value || null)}
                className={adminInputClass}
              />
            </FormField>
            <FormField label="Region" htmlFor="loc-region">
              <input
                id="loc-region"
                value={draft.region ?? ""}
                onChange={(e) => patchDraft("region", e.target.value || null)}
                className={adminInputClass}
              />
            </FormField>
            <FormField label="Postal Code" htmlFor="loc-postal">
              <input
                id="loc-postal"
                value={draft.postalCode ?? ""}
                onChange={(e) => patchDraft("postalCode", e.target.value || null)}
                className={adminInputClass}
              />
            </FormField>
            <FormField label="Country Code (ISO-2)" htmlFor="loc-country">
              <input
                id="loc-country"
                maxLength={2}
                value={draft.countryCode}
                onChange={(e) => patchDraft("countryCode", e.target.value.toUpperCase())}
                className={adminInputClass}
              />
            </FormField>
            <FormField label="Latitude" htmlFor="loc-lat" hint="-90 to 90" error={fieldErrors.latitude}>
              <input
                id="loc-lat"
                type="number"
                step="any"
                value={draft.latitude ?? ""}
                onChange={(e) =>
                  patchDraft("latitude", e.target.value === "" ? null : Number(e.target.value))
                }
                className={adminInputClass}
              />
            </FormField>
            <FormField label="Longitude" htmlFor="loc-lng" hint="-180 to 180" error={fieldErrors.longitude}>
              <input
                id="loc-lng"
                type="number"
                step="any"
                value={draft.longitude ?? ""}
                onChange={(e) =>
                  patchDraft("longitude", e.target.value === "" ? null : Number(e.target.value))
                }
                className={adminInputClass}
              />
            </FormField>
            <FormField label="Google Maps Directions URL" htmlFor="loc-maps" error={fieldErrors.googleMapsUrl}>
              <input
                id="loc-maps"
                value={draft.googleMapsUrl ?? ""}
                onChange={(e) => patchDraft("googleMapsUrl", e.target.value || null)}
                placeholder="https://maps.google.com/…"
                className={adminInputClass}
              />
            </FormField>
            <FormField label="Google Maps Embed URL" htmlFor="loc-embed" error={fieldErrors.googleMapsEmbedUrl}>
              <input
                id="loc-embed"
                value={draft.googleMapsEmbedUrl ?? ""}
                onChange={(e) => patchDraft("googleMapsEmbedUrl", e.target.value || null)}
                placeholder="https://www.google.com/maps/embed?…"
                className={adminInputClass}
              />
            </FormField>
          </div>
        </FormSection>
      )}

      {/* MEDIA TAB */}
      {tab === "media" && (
        <div className="space-y-5">
          <FormSection
            title="Cover & Social Photographs"
            description="Removing an association does not delete the underlying shared asset."
          >
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
              {[
                {
                  label: "Cover / Hero Image",
                  asset: heroAsset,
                  onSelect: () => setPickerTarget("hero"),
                  onRemove: () => patchDraft("heroMediaId", null),
                },
                {
                  label: "Social Sharing (OG) Image",
                  asset: ogAsset,
                  onSelect: () => setPickerTarget("og"),
                  onRemove: () => patchDraft("ogMediaId", null),
                },
              ].map((slot) => (
                <div key={slot.label} className="space-y-2">
                  <p className="text-xs font-semibold text-[#232923]">{slot.label}</p>
                  <div className="relative aspect-[16/10] w-full overflow-hidden rounded-[6px] border border-[#E6D4B7] bg-[#F8F5EE]">
                    {slot.asset?.previewUrl ? (
                      <img
                        src={slot.asset.previewUrl}
                        alt={slot.asset.altText || slot.label}
                        loading="lazy"
                        decoding="async"
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      <div className="flex h-full flex-col items-center justify-center text-[#62685F] text-xs gap-1">
                        <ImageIcon className="h-6 w-6 opacity-40" aria-hidden="true" />
                        <span>No image selected</span>
                      </div>
                    )}
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={slot.onSelect}
                      className={adminSecondaryBtnClass}
                    >
                      {slot.asset ? "Replace" : "Choose or Upload"}
                    </button>
                    {slot.asset && (
                      <button
                        type="button"
                        onClick={slot.onRemove}
                        className={adminDangerBtnClass}
                      >
                        Remove Association
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </FormSection>

          <FormSection
            title="Property Gallery"
            description="Reorder photographs and maintain accurate captions and alternative text."
            actions={
              <button
                type="button"
                onClick={() => setPickerTarget("gallery")}
                className={adminPrimaryBtnClass}
              >
                <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Add Photographs</span>
              </button>
            }
          >
            {draft.gallery.length === 0 ? (
              <p className="text-xs text-[#62685F]">
                No property gallery photographs added yet.
              </p>
            ) : (
              <ul className="space-y-3">
                {draft.gallery.map((item, idx) => {
                  const asset = mediaById.get(item.mediaAssetId);
                  return (
                    <li
                      key={`${item.mediaAssetId}-${idx}`}
                      className="flex flex-col sm:flex-row gap-3 rounded-[6px] border border-[#E6D4B7] p-3 bg-[#F8F5EE]/30"
                    >
                      <div className="h-24 w-36 rounded-[4px] bg-[#F8F5EE] overflow-hidden shrink-0">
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
                      <div className="flex sm:flex-col items-center justify-end gap-1 shrink-0">
                        <button
                          type="button"
                          disabled={idx === 0}
                          onClick={() => moveGalleryItem(idx, -1)}
                          aria-label="Move image up"
                          className="rounded p-1.5 text-[#263E32] hover:bg-white disabled:opacity-30 cursor-pointer"
                        >
                          <ArrowUp className="h-4 w-4" aria-hidden="true" />
                        </button>
                        <button
                          type="button"
                          disabled={idx === draft.gallery.length - 1}
                          onClick={() => moveGalleryItem(idx, 1)}
                          aria-label="Move image down"
                          className="rounded p-1.5 text-[#263E32] hover:bg-white disabled:opacity-30 cursor-pointer"
                        >
                          <ArrowDown className="h-4 w-4" aria-hidden="true" />
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            const copy = draft.gallery
                              .filter((_, i) => i !== idx)
                              .map((g, i) => ({ ...g, sortOrder: i }));
                            patchDraft("gallery", copy);
                          }}
                          aria-label="Remove image from property gallery"
                          className="rounded p-1.5 text-[#9E3A2A] hover:bg-[#9E3A2A]/10 cursor-pointer"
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

      {/* ACCOMMODATION TAB */}
      {tab === "accommodation" && (
        <FormSection
          title="Accommodation Categories"
          description={`${rooms.length} room categories · ${initialData.unitCount} physical bookable units configured.`}
          actions={
            canManageRooms ? (
              <Link
                href={`/admin/rooms/new?propertyId=${initialData.id}`}
                className={adminPrimaryBtnClass}
              >
                <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Add Accommodation</span>
              </Link>
            ) : undefined
          }
        >
          {rooms.length === 0 ? (
            <p className="text-xs text-[#62685F]">
              No accommodation categories have been added to this property yet.
            </p>
          ) : (
            <ul className="divide-y divide-[#F8F5EE] rounded-[6px] border border-[#E6D4B7]">
              {rooms.map((room, idx) => (
                <li
                  key={room.id}
                  className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-4"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="h-12 w-16 rounded-[4px] bg-[#F8F5EE] overflow-hidden shrink-0">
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
                      <div className="flex items-center gap-2">
                        <Link
                          href={`/admin/rooms/${room.id}`}
                          className="font-semibold text-sm text-[#232923] hover:text-[#263E32] truncate"
                        >
                          {room.name}
                        </Link>
                        <StatusBadge status={room.status} />
                      </div>
                      <p className="text-xs text-[#62685F]">
                        Max {room.maxGuests} guests · {room.unitCount} bookable units
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    {canManageRooms && (
                      <>
                        <button
                          type="button"
                          disabled={idx === 0}
                          onClick={() => void moveRoom(idx, -1)}
                          aria-label="Move room up"
                          className="rounded p-1.5 text-[#263E32] hover:bg-[#F8F5EE] disabled:opacity-30 cursor-pointer"
                        >
                          <ArrowUp className="h-4 w-4" aria-hidden="true" />
                        </button>
                        <button
                          type="button"
                          disabled={idx === rooms.length - 1}
                          onClick={() => void moveRoom(idx, 1)}
                          aria-label="Move room down"
                          className="rounded p-1.5 text-[#263E32] hover:bg-[#F8F5EE] disabled:opacity-30 cursor-pointer"
                        >
                          <ArrowDown className="h-4 w-4" aria-hidden="true" />
                        </button>
                      </>
                    )}
                    <Link href={`/admin/rooms/${room.id}`} className={adminSecondaryBtnClass}>
                      Edit
                    </Link>
                    {canPublish && room.status !== "archived" && (
                      <button
                        type="button"
                        onClick={async () => {
                          const res = await setRoomLifecycleAction(room.id, "archived");
                          if (res.ok) {
                            setRooms((prev) =>
                              prev.map((r) =>
                                r.id === room.id ? { ...r, status: "archived" } : r
                              )
                            );
                            pushToast({ tone: "success", title: "Room archived" });
                          } else {
                            pushToast({ tone: "error", title: "Error", description: res.error });
                          }
                        }}
                        className="rounded p-1.5 text-[#62685F] hover:text-[#9E3A2A] cursor-pointer"
                        title="Archive room"
                      >
                        <Archive className="h-4 w-4" aria-hidden="true" />
                      </button>
                    )}
                  </div>
                </li>
              ))}
            </ul>
          )}
        </FormSection>
      )}

      {/* AMENITIES TAB */}
      {tab === "amenities" && (
        <FormSection
          title="Property Amenities"
          description="Assign amenities from the shared catalogue grouped by category."
        >
          <div className="space-y-5">
            {amenitiesByCategory.map(([category, items]) => (
              <div key={category} className="space-y-2">
                <h3 className="text-xs font-semibold uppercase tracking-[0.1em] text-[#62685F]">
                  {category}
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2">
                  {items.map((a) => {
                    const checked = draft.amenityIds.includes(a.id);
                    return (
                      <label
                        key={a.id}
                        className={`flex items-center gap-2.5 rounded-[4px] border px-3 py-2 text-xs cursor-pointer transition-colors ${
                          checked
                            ? "border-[#263E32] bg-[#263E32]/[0.06] text-[#232923] font-medium"
                            : "border-[#E6D4B7] bg-white text-[#62685F]"
                        }`}
                      >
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
                      </label>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>
        </FormSection>
      )}

      {/* CONTACT TAB */}
      {tab === "contact" && (
        <FormSection
          title="Property Contacts"
          description="Public enquiries automatically route to this property's published contacts."
          actions={
            <button
              type="button"
              onClick={() =>
                patchDraft("contacts", [
                  ...draft.contacts,
                  {
                    contactType: "phone",
                    label: "Phone",
                    value: "",
                    isPublic: true,
                    isPrimary: draft.contacts.length === 0,
                    sortOrder: draft.contacts.length,
                  },
                ])
              }
              className={adminSecondaryBtnClass}
            >
              <Plus className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Add Contact</span>
            </button>
          }
        >
          {draft.contacts.length === 0 ? (
            <p className="text-xs text-[#62685F]">No contacts configured yet.</p>
          ) : (
            <div className="space-y-3">
              {draft.contacts.map((contact, idx) => (
                <div
                  key={idx}
                  className="grid grid-cols-1 sm:grid-cols-12 gap-2.5 items-end rounded-[4px] border border-[#E6D4B7] p-3"
                >
                  <div className="sm:col-span-3">
                    <FormField label="Type">
                      <select
                        value={contact.contactType}
                        onChange={(e) => {
                          const copy = [...draft.contacts];
                          copy[idx] = {
                            ...contact,
                            contactType: e.target.value as PropertyDraftInput["contacts"][number]["contactType"],
                          };
                          patchDraft("contacts", copy);
                        }}
                        className={adminSelectClass}
                      >
                        <option value="phone">Phone</option>
                        <option value="whatsapp">WhatsApp</option>
                        <option value="email">Email</option>
                        <option value="directions">Directions</option>
                        <option value="emergency">Emergency</option>
                      </select>
                    </FormField>
                  </div>
                  <div className="sm:col-span-3">
                    <FormField label="Label">
                      <input
                        value={contact.label}
                        onChange={(e) => {
                          const copy = [...draft.contacts];
                          copy[idx] = { ...contact, label: e.target.value };
                          patchDraft("contacts", copy);
                        }}
                        className={adminInputClass}
                      />
                    </FormField>
                  </div>
                  <div className="sm:col-span-4">
                    <FormField label="Value" error={fieldErrors[`contacts.${idx}.value`]}>
                      <input
                        value={contact.value}
                        onChange={(e) => {
                          const copy = [...draft.contacts];
                          copy[idx] = { ...contact, value: e.target.value };
                          patchDraft("contacts", copy);
                        }}
                        className={adminInputClass}
                      />
                    </FormField>
                  </div>
                  <div className="sm:col-span-2 flex items-center justify-between gap-2 pb-1">
                    <label className="inline-flex items-center gap-1 text-[11px]">
                      <input
                        type="checkbox"
                        checked={contact.isPublic}
                        onChange={(e) => {
                          const copy = [...draft.contacts];
                          copy[idx] = { ...contact, isPublic: e.target.checked };
                          patchDraft("contacts", copy);
                        }}
                        className="accent-[#263E32]"
                      />
                      Public
                    </label>
                    <button
                      type="button"
                      onClick={() =>
                        patchDraft(
                          "contacts",
                          draft.contacts.filter((_, i) => i !== idx)
                        )
                      }
                      aria-label="Remove contact"
                      className="p-1.5 text-[#9E3A2A] hover:bg-[#9E3A2A]/10 rounded cursor-pointer"
                    >
                      <Trash2 className="h-4 w-4" aria-hidden="true" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </FormSection>
      )}

      {/* POLICIES TAB */}
      {tab === "policies" && (
        <FormSection
          title="Policies & House Rules"
          description="Only add verified property policies."
          actions={
            <button
              type="button"
              onClick={() =>
                patchDraft("policies", [
                  ...draft.policies,
                  {
                    categoryKey: "house_rules",
                    title: "",
                    description: "",
                    iconKey: null,
                    sortOrder: draft.policies.length,
                    status: "published",
                  },
                ])
              }
              className={adminSecondaryBtnClass}
            >
              <Plus className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Add Policy</span>
            </button>
          }
        >
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pb-3 border-b border-[#F8F5EE]">
            <FormField label="Check-in Summary" htmlFor="pol-in">
              <input
                id="pol-in"
                value={draft.checkInPolicy ?? ""}
                onChange={(e) => patchDraft("checkInPolicy", e.target.value || null)}
                className={adminInputClass}
              />
            </FormField>
            <FormField label="Check-out Summary" htmlFor="pol-out">
              <input
                id="pol-out"
                value={draft.checkOutPolicy ?? ""}
                onChange={(e) => patchDraft("checkOutPolicy", e.target.value || null)}
                className={adminInputClass}
              />
            </FormField>
          </div>

          {draft.policies.length === 0 ? (
            <p className="text-xs text-[#62685F]">No detailed policy entries added.</p>
          ) : (
            <div className="space-y-3">
              {draft.policies.map((pol, idx) => (
                <div
                  key={idx}
                  className="rounded-[4px] border border-[#E6D4B7] p-3 space-y-2.5"
                >
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                    <FormField label="Category">
                      <select
                        value={pol.categoryKey}
                        onChange={(e) => {
                          const copy = [...draft.policies];
                          copy[idx] = {
                            ...pol,
                            categoryKey: e.target.value as PropertyDraftInput["policies"][number]["categoryKey"],
                          };
                          patchDraft("policies", copy);
                        }}
                        className={adminSelectClass}
                      >
                        <option value="check_in">Check-in</option>
                        <option value="check_out">Check-out</option>
                        <option value="smoking">Smoking</option>
                        <option value="pets">Pets</option>
                        <option value="guests">Guests</option>
                        <option value="house_rules">House Rules</option>
                        <option value="other">Other</option>
                      </select>
                    </FormField>
                    <FormField label="Title">
                      <input
                        value={pol.title}
                        onChange={(e) => {
                          const copy = [...draft.policies];
                          copy[idx] = { ...pol, title: e.target.value };
                          patchDraft("policies", copy);
                        }}
                        className={adminInputClass}
                      />
                    </FormField>
                    <FormField label="Visibility">
                      <select
                        value={pol.status}
                        onChange={(e) => {
                          const copy = [...draft.policies];
                          copy[idx] = {
                            ...pol,
                            status: e.target.value as "published" | "archived",
                          };
                          patchDraft("policies", copy);
                        }}
                        className={adminSelectClass}
                      >
                        <option value="published">Active</option>
                        <option value="archived">Archived</option>
                      </select>
                    </FormField>
                  </div>
                  <div className="flex gap-2 items-start">
                    <textarea
                      rows={2}
                      value={pol.description}
                      onChange={(e) => {
                        const copy = [...draft.policies];
                        copy[idx] = { ...pol, description: e.target.value };
                        patchDraft("policies", copy);
                      }}
                      className={adminTextareaClass}
                    />
                    <button
                      type="button"
                      onClick={() =>
                        patchDraft(
                          "policies",
                          draft.policies.filter((_, i) => i !== idx)
                        )
                      }
                      aria-label="Remove policy"
                      className="p-2 text-[#9E3A2A] hover:bg-[#9E3A2A]/10 rounded cursor-pointer shrink-0"
                    >
                      <Trash2 className="h-4 w-4" aria-hidden="true" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </FormSection>
      )}

      {/* EXPERIENCES TAB */}
      {tab === "experiences" && (
        <FormSection
          title="Nearby Experiences"
          description="Select relevant island experiences to show on this property page. Full experience editing arrives in Phase 3B."
        >
          {initialData.experiences.length === 0 ? (
            <p className="text-xs text-[#62685F]">No experiences available yet.</p>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {initialData.experiences.map((exp) => {
                const checked = draft.experienceIds.includes(exp.id);
                return (
                  <label
                    key={exp.id}
                    className={`flex items-center justify-between gap-2 rounded-[4px] border px-3 py-2.5 text-xs cursor-pointer ${
                      checked
                        ? "border-[#263E32] bg-[#263E32]/[0.06]"
                        : "border-[#E6D4B7] bg-white"
                    }`}
                  >
                    <span className="flex items-center gap-2 min-w-0">
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() =>
                          patchDraft(
                            "experienceIds",
                            checked
                              ? draft.experienceIds.filter((id) => id !== exp.id)
                              : [...draft.experienceIds, exp.id]
                          )
                        }
                        className="accent-[#263E32]"
                      />
                      <span className="font-medium text-[#232923] truncate">
                        {exp.title}
                      </span>
                    </span>
                    <span className="text-[11px] text-[#62685F] shrink-0">
                      {exp.distanceLabel ?? ""}
                    </span>
                  </label>
                );
              })}
            </div>
          )}
        </FormSection>
      )}

      {/* BOOKING TAB */}
      {tab === "booking" && (
        <FormSection
          title="Booking & Integration Configuration"
          description="Online booking remains disabled until verified Smoobu API credentials and unit mappings are activated in Phase 5."
        >
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
            <div className="rounded-[4px] border border-[#E6D4B7] bg-[#F8F5EE]/50 p-4 space-y-1.5">
              <p className="font-semibold text-[#232923]">Active Booking Mode</p>
              <StatusBadge status="enquiry_only" />
              <p className="text-[#62685F] leading-[1.5]">
                Guest requests route directly to this property&apos;s published phone / WhatsApp enquiry workflow.
              </p>
            </div>
            <div className="rounded-[4px] border border-[#E6D4B7] bg-[#F8F5EE]/50 p-4 space-y-1.5">
              <p className="font-semibold text-[#232923]">Smoobu Sync Status</p>
              <StatusBadge
                status={initialData.hasSmoobuAccount ? "mapped" : "unmapped"}
                label={initialData.hasSmoobuAccount ? "Linked (Phase 5)" : "Not Configured"}
              />
              <p className="text-[#62685F] leading-[1.5]">
                Smoobu credential management is restricted to Super Admins during Phase 5.
              </p>
            </div>
          </div>
        </FormSection>
      )}

      {/* SEO TAB */}
      {tab === "seo" && (
        <FormSection
          title="Search Engine Optimization"
          description="Preview how this property appears in search results and control indexing."
        >
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <FormField label="SEO Title" htmlFor="seo-title" hint="Recommended: 50–60 characters">
              <input
                id="seo-title"
                value={draft.seo.title ?? ""}
                onChange={(e) =>
                  patchDraft("seo", { ...draft.seo, title: e.target.value || null })
                }
                className={adminInputClass}
              />
            </FormField>
            <FormField
              label="Canonical Path Override"
              htmlFor="seo-canon"
              hint="Optional relative path starting with /"
              error={fieldErrors["seo.canonicalPath"]}
            >
              <input
                id="seo-canon"
                value={draft.seo.canonicalPath ?? ""}
                onChange={(e) =>
                  patchDraft("seo", {
                    ...draft.seo,
                    canonicalPath: e.target.value || null,
                  })
                }
                placeholder={`/properties/${draft.slug}`}
                className={adminInputClass}
              />
            </FormField>
          </div>
          <FormField label="Meta Description" htmlFor="seo-desc" hint="Recommended: 140–160 characters">
            <textarea
              id="seo-desc"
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
              {seoOgAsset ? "Change Social Image" : "Select Social Image"}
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

          <div className="rounded-[6px] border border-[#E6D4B7] bg-[#F8F5EE]/50 p-4 space-y-1 max-w-xl">
            <p className="text-[11px] uppercase tracking-[0.1em] text-[#62685F]">
              Search Preview
            </p>
            <p className="text-base font-medium text-[#1A0DAB] truncate">
              {draft.seo.title || draft.name}
            </p>
            <p className="text-xs text-[#006621]">
              /properties/{draft.slug}
            </p>
            <p className="text-xs text-[#4D5156] line-clamp-2">
              {draft.seo.description || draft.shortDescription || "Add a meta description to improve search snippets."}
            </p>
          </div>
        </FormSection>
      )}

      {/* PUBLISHING TAB */}
      {tab === "publishing" && (
        <FormSection
          title="Publication Status & Lifecycle"
          description="Verify readiness before publishing draft changes to the live website."
        >
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="space-y-3 text-xs">
              <div className="flex items-center justify-between border-b border-[#F8F5EE] pb-2">
                <span className="text-[#62685F]">Current Status</span>
                <StatusBadge status={initialData.status} />
              </div>
              <div className="flex items-center justify-between border-b border-[#F8F5EE] pb-2">
                <span className="text-[#62685F]">Draft State</span>
                <span className="font-semibold text-[#232923]">
                  {isDirty
                    ? "Unsaved edits"
                    : hasUnpublished
                      ? "Unpublished draft ready"
                      : "Synced with live"}
                </span>
              </div>
              <div className="flex items-center justify-between border-b border-[#F8F5EE] pb-2">
                <span className="text-[#62685F]">Last Published</span>
                <span className="text-[#232923]">
                  {initialData.publishedAt
                    ? new Date(initialData.publishedAt).toLocaleString("en-GB")
                    : "Never published"}
                </span>
              </div>
              <div className="flex items-center justify-between border-b border-[#F8F5EE] pb-2">
                <span className="text-[#62685F]">Draft Revision</span>
                <span className="text-[#232923]">v{revisionVersion}</span>
              </div>
            </div>

            <div className="space-y-2">
              <p className="text-xs font-semibold text-[#232923]">
                Publication Readiness Checklist
              </p>
              <ul className="space-y-1.5">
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
                    <div>
                      <span className={item.passed ? "text-[#232923]" : "text-[#62685F]"}>
                        {item.label}
                        {item.blocking && !item.passed ? " (required)" : ""}
                      </span>
                      {item.detail && (
                        <p className="text-[11px] text-[#62685F]">{item.detail}</p>
                      )}
                    </div>
                  </li>
                ))}
              </ul>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 pt-4 border-t border-[#F8F5EE]">
            <Link
              href={`/admin/properties/${initialData.id}/preview`}
              className={adminSecondaryBtnClass}
            >
              <Eye className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Open Authenticated Preview</span>
            </Link>
            {canPublish && initialData.status === "published" && (
              <button
                type="button"
                onClick={() => setConfirmAction("unpublish")}
                className={adminSecondaryBtnClass}
              >
                <EyeOff className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Unpublish</span>
              </button>
            )}
            {canPublish && initialData.status !== "archived" && !initialData.isPrimary && (
              <button
                type="button"
                onClick={() => setConfirmAction("archive")}
                className={adminDangerBtnClass}
              >
                <Archive className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Archive Property</span>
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
            {canDelete && initialData.status !== "published" && !initialData.isPrimary && (
              <button
                type="button"
                onClick={() => setConfirmAction("delete")}
                className={adminDangerBtnClass}
              >
                <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Delete Permanently</span>
              </button>
            )}
          </div>
        </FormSection>
      )}

      {/* Media Picker Modal */}
      <MediaPickerModal
        open={Boolean(pickerTarget)}
        title={
          pickerTarget === "hero"
            ? "Select Property Cover Image"
            : pickerTarget === "gallery"
              ? "Add Property Gallery Images"
              : "Select Social Sharing Image"
        }
        propertyId={initialData.id}
        assets={mediaAssets}
        multiple={pickerTarget === "gallery"}
        selectedIds={
          pickerTarget === "hero" && draft.heroMediaId
            ? [draft.heroMediaId]
            : pickerTarget === "og" && draft.ogMediaId
              ? [draft.ogMediaId]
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
          } else if (pickerTarget === "og" && chosen[0]) {
            patchDraft("ogMediaId", chosen[0].id);
          } else if (pickerTarget === "seoOg" && chosen[0]) {
            patchDraft("seo", { ...draft.seo, ogMediaId: chosen[0].id });
          } else if (pickerTarget === "gallery") {
            const existingMap = new Map(
              draft.gallery.map((g) => [g.mediaAssetId, g])
            );
            const next = chosen.map((asset, i) => {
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
            });
            patchDraft(
              "gallery",
              next.map((item, i) => ({ ...item, sortOrder: i }))
            );
          }
        }}
      />

      {/* Confirm Lifecycle Dialog */}
      <ConfirmDialog
        open={Boolean(confirmAction)}
        title={
          confirmAction === "publish"
            ? "Publish changes to the live website?"
            : confirmAction === "archive"
              ? "Archive this property?"
              : confirmAction === "unpublish"
                ? "Unpublish this property?"
                : confirmAction === "restore"
                  ? "Restore property to draft?"
                  : "Permanently delete this property?"
        }
        description={
          confirmAction === "publish"
            ? "Draft edits and any referenced private draft photographs will be promoted and made publicly visible."
            : confirmAction === "archive"
              ? "The property will disappear from public routes and the sitemap, while remaining safe in internal history."
              : confirmAction === "unpublish"
                ? "The property will return to draft status and be hidden from the public website."
                : confirmAction === "restore"
                  ? "The property will return to draft status so you can review and publish it."
                  : "This action cannot be undone. Properties with rooms, units, or reservations cannot be deleted."
        }
        tone={confirmAction === "archive" || confirmAction === "delete" ? "danger" : "default"}
        confirmLabel={
          confirmAction === "publish"
            ? "Publish Changes"
            : confirmAction === "archive"
              ? "Archive"
              : confirmAction === "unpublish"
                ? "Unpublish"
                : confirmAction === "restore"
                  ? "Restore"
                  : "Delete Permanently"
        }
        busy={publishing}
        onConfirm={() => {
          if (confirmAction === "publish") void handlePublish();
          else if (confirmAction) void handleLifecycle(confirmAction);
        }}
        onCancel={() => setConfirmAction(null)}
      />
    </div>
  );
}
