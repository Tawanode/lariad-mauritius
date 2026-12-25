"use client";

import { useState } from "react";
import dynamic from "next/dynamic";
import { useRouter } from "next/navigation";
import { Save, Send, Archive, RotateCcw, Image as ImageIcon } from "lucide-react";
import type { AdminMediaAssetItem, AdminPropertyListItem } from "@/lib/admin/types";
import type { AdminExperienceListItem } from "@/lib/admin/phase3b-types";
import { slugify } from "@/lib/admin/validation";
import {
  createExperienceAction,
  saveExperienceDraftAction,
  publishExperienceAction,
  setExperienceStatusAction,
} from "@/app/(admin)/admin/experiences/actions";
import { PageHeader } from "@/components/admin/ui/PageHeader";
import { StatusBadge } from "@/components/admin/ui/StatusBadge";
import {
  FormField,
  FormSection,
  adminDangerBtnClass,
  adminInputClass,
  adminPrimaryBtnClass,
  adminSecondaryBtnClass,
  adminTextareaClass,
} from "@/components/admin/ui/FormPrimitives";
import { useToast } from "@/components/admin/ui/ToastProvider";
import { EntityFrenchTranslationsPanel } from "@/components/admin/ui/EntityFrenchTranslationsPanel";

const MediaPickerModal = dynamic(
  () => import("@/components/admin/ui/MediaPickerModal").then((m) => m.MediaPickerModal),
  { ssr: false }
);

export function ExperienceEditorClient({
  mode,
  initialExperience,
  properties,
  mediaLibrary,
  isSuperAdmin,
}: {
  mode: "create" | "edit";
  initialExperience?: AdminExperienceListItem;
  properties: AdminPropertyListItem[];
  mediaLibrary: AdminMediaAssetItem[];
  isSuperAdmin: boolean;
}) {
  const router = useRouter();
  const { pushToast } = useToast();

  const [assets, setAssets] = useState(mediaLibrary);
  const [pickerOpen, setPickerOpen] = useState(false);
  const [busy, setBusy] = useState(false);

  const [title, setTitle] = useState(initialExperience?.title ?? "");
  const [slug, setSlug] = useState(initialExperience?.slug ?? "");
  const [category, setCategory] = useState(initialExperience?.category ?? "");
  const [shortDescription, setShortDescription] = useState(initialExperience?.shortDescription ?? "");
  const [description, setDescription] = useState(initialExperience?.description ?? "");
  const [locationLabel, setLocationLabel] = useState(initialExperience?.locationLabel ?? "");
  const [distanceLabel, setDistanceLabel] = useState(initialExperience?.distanceLabel ?? "");
  const [travelTimeLabel, setTravelTimeLabel] = useState(initialExperience?.travelTimeLabel ?? "");
  const [transportInfo, setTransportInfo] = useState(initialExperience?.transportInfo ?? "");
  const [directionsUrl, setDirectionsUrl] = useState(initialExperience?.directionsUrl ?? "");
  const [mediaAssetId, setMediaAssetId] = useState<string | null>(initialExperience?.mediaAssetId ?? null);
  const [isFeatured, setIsFeatured] = useState(initialExperience?.isFeatured ?? false);
  const [sortOrder, setSortOrder] = useState(initialExperience?.sortOrder ?? 0);
  const [propertyLinks, setPropertyLinks] = useState(
    (initialExperience?.propertyLinks ?? []).map((pl) => ({
      propertyId: pl.propertyId,
      distanceOverride: pl.distanceOverride ?? "",
      travelTimeOverride: pl.travelTimeOverride ?? "",
    }))
  );

  const selectedMedia = assets.find((a) => a.id === mediaAssetId);
  const selectedPreviewUrl =
    selectedMedia?.previewUrl ??
    (mediaAssetId && mediaAssetId === initialExperience?.mediaAssetId
      ? initialExperience?.imageUrl ?? null
      : null);

  const buildPayload = () => ({
    title: title.trim(),
    slug: (slug || slugify(title)).trim(),
    category: category.trim() || null,
    shortDescription: shortDescription.trim() || null,
    description: description.trim() || null,
    locationLabel: locationLabel.trim() || null,
    distanceLabel: distanceLabel.trim() || null,
    travelTimeLabel: travelTimeLabel.trim() || null,
    transportInfo: transportInfo.trim() || null,
    directionsUrl: directionsUrl.trim() || null,
    mediaAssetId,
    isFeatured,
    sortOrder: Number(sortOrder),
    propertyLinks: propertyLinks.map((pl) => ({
      propertyId: pl.propertyId,
      distanceOverride: pl.distanceOverride.trim() || null,
      travelTimeOverride: pl.travelTimeOverride.trim() || null,
    })),
  });

  const handleSave = async () => {
    setBusy(true);
    const res =
      mode === "create"
        ? await createExperienceAction(buildPayload())
        : await saveExperienceDraftAction(initialExperience!.id, buildPayload());
    setBusy(false);
    if (!res.ok) {
      pushToast({ tone: "error", title: "Save failed", description: res.error });
      return;
    }
    pushToast({ tone: "success", title: mode === "create" ? "Draft experience created" : "Draft saved" });
    if (mode === "create" && "data" in res && res.data?.id) {
      router.push(`/admin/experiences/${res.data.id}`);
    }
  };

  const handlePublish = async () => {
    if (!initialExperience) return;
    setBusy(true);
    const saveRes = await saveExperienceDraftAction(initialExperience.id, buildPayload());
    if (!saveRes.ok) {
      setBusy(false);
      pushToast({ tone: "error", title: "Save failed", description: saveRes.error });
      return;
    }
    const res = await publishExperienceAction(initialExperience.id);
    setBusy(false);
    if (!res.ok) {
      pushToast({ tone: "error", title: "Publish failed", description: res.error });
      return;
    }
    pushToast({ tone: "success", title: "Experience published" });
  };

  return (
    <div className="space-y-5 max-w-4xl">
      <PageHeader
        breadcrumbs={[
          { label: "Dashboard", href: "/admin" },
          { label: "Experiences", href: "/admin/experiences" },
          { label: mode === "create" ? "New Experience" : title },
        ]}
        title={mode === "create" ? "Add Experience" : title}
        badge={initialExperience ? <StatusBadge status={initialExperience.status} /> : undefined}
        actions={
          isSuperAdmin ? (
            <>
              <button type="button" disabled={busy} onClick={() => void handleSave()} className={adminSecondaryBtnClass}>
                <Save className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Save Draft</span>
              </button>
              {mode === "edit" && (
                <button type="button" disabled={busy} onClick={() => void handlePublish()} className={adminPrimaryBtnClass}>
                  <Send className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Publish</span>
                </button>
              )}
            </>
          ) : undefined
        }
      />

      <FormSection title="Attraction Details" description="Only enter verified distances, travel times, and locations.">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <FormField label="Title" required>
            <input
              value={title}
              onChange={(e) => {
                setTitle(e.target.value);
                if (mode === "create") setSlug(slugify(e.target.value));
              }}
              className={adminInputClass}
            />
          </FormField>
          <FormField label="URL Slug" required>
            <input value={slug} onChange={(e) => setSlug(slugify(e.target.value))} className={adminInputClass} />
          </FormField>
          <FormField label="Category">
            <input value={category} onChange={(e) => setCategory(e.target.value)} placeholder="e.g., Local Market & Culture" className={adminInputClass} />
          </FormField>
          <FormField label="Verified Location">
            <input value={locationLabel} onChange={(e) => setLocationLabel(e.target.value)} placeholder="e.g., Papeete, Tahiti" className={adminInputClass} />
          </FormField>
          <FormField label="Default Distance">
            <input value={distanceLabel} onChange={(e) => setDistanceLabel(e.target.value)} placeholder="e.g., ~7 km" className={adminInputClass} />
          </FormField>
          <FormField label="Default Travel Time">
            <input value={travelTimeLabel} onChange={(e) => setTravelTimeLabel(e.target.value)} placeholder="e.g., ~12 min drive" className={adminInputClass} />
          </FormField>
          <FormField label="Transport Info">
            <input value={transportInfo} onChange={(e) => setTransportInfo(e.target.value)} placeholder="Optional verified transit note" className={adminInputClass} />
          </FormField>
          <FormField label="Directions URL (HTTPS)">
            <input value={directionsUrl} onChange={(e) => setDirectionsUrl(e.target.value)} placeholder="https://maps.google.com/…" className={adminInputClass} />
          </FormField>
        </div>

        <FormField label="Short Description">
          <textarea rows={2} value={shortDescription} onChange={(e) => setShortDescription(e.target.value)} className={adminTextareaClass} />
        </FormField>
        <FormField label="Detailed Description">
          <textarea rows={4} value={description} onChange={(e) => setDescription(e.target.value)} className={adminTextareaClass} />
        </FormField>

        <div className="flex flex-wrap items-center gap-6">
          <label className="inline-flex items-center gap-2 text-xs font-medium">
            <input type="checkbox" checked={isFeatured} onChange={(e) => setIsFeatured(e.target.checked)} className="accent-[#263E32]" />
            Featured experience
          </label>
          <FormField label="Display Order">
            <input type="number" min={0} value={sortOrder} onChange={(e) => setSortOrder(Number(e.target.value))} className={`${adminInputClass} w-28`} />
          </FormField>
        </div>
      </FormSection>

      <FormSection title="Featured Photograph">
        <div className="flex flex-col sm:flex-row gap-4 items-start">
          <div className="aspect-[16/10] w-64 rounded-[6px] border border-[#E6D4B7] bg-[#F8F5EE] overflow-hidden shrink-0">
            {selectedPreviewUrl ? (
              <img src={selectedPreviewUrl} alt={selectedMedia?.altText || initialExperience?.imageAlt || title} loading="lazy" decoding="async" className="h-full w-full object-cover" />
            ) : (
              <div className="flex h-full items-center justify-center text-[#62685F]">
                <ImageIcon className="h-6 w-6 opacity-40" aria-hidden="true" />
              </div>
            )}
          </div>
          <div className="flex gap-2">
            <button type="button" onClick={() => setPickerOpen(true)} className={adminSecondaryBtnClass}>
              {selectedPreviewUrl ? "Change Image" : "Choose or Upload"}
            </button>
            {selectedPreviewUrl && (
              <button type="button" onClick={() => setMediaAssetId(null)} className={adminDangerBtnClass}>
                Remove
              </button>
            )}
          </div>
        </div>
      </FormSection>

      <EntityFrenchTranslationsPanel
        entityType="experience"
        entityId={initialExperience?.id ?? null}
        title="Experience French Translations (FR)"
        canPublish={isSuperAdmin}
        fields={[
          { fieldName: "title", label: "Title", enValue: title },
          { fieldName: "category", label: "Category", enValue: category },
          { fieldName: "distance_label", label: "Distance Label", enValue: distanceLabel },
          { fieldName: "description", label: "Description", enValue: description, multiline: true },
        ]}
      />

      <FormSection title="Property Associations & Overrides" description="Optional property-specific distance or travel time overrides.">
        <div className="space-y-2.5">
          {properties.map((p) => {
            const link = propertyLinks.find((pl) => pl.propertyId === p.id);
            return (
              <div key={p.id} className="rounded-[4px] border border-[#E6D4B7] p-3 space-y-2">
                <label className="inline-flex items-center gap-2 text-xs font-semibold text-[#232923] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={Boolean(link)}
                    onChange={(e) => {
                      if (e.target.checked) {
                        setPropertyLinks((prev) => [
                          ...prev,
                          { propertyId: p.id, distanceOverride: "", travelTimeOverride: "" },
                        ]);
                      } else {
                        setPropertyLinks((prev) => prev.filter((pl) => pl.propertyId !== p.id));
                      }
                    }}
                    className="accent-[#263E32]"
                  />
                  <span>{p.name}</span>
                </label>
                {link && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pl-5">
                    <input
                      placeholder="Distance override (optional)"
                      value={link.distanceOverride}
                      onChange={(e) =>
                        setPropertyLinks((prev) =>
                          prev.map((pl) =>
                            pl.propertyId === p.id ? { ...pl, distanceOverride: e.target.value } : pl
                          )
                        )
                      }
                      className={adminInputClass}
                    />
                    <input
                      placeholder="Travel time override (optional)"
                      value={link.travelTimeOverride}
                      onChange={(e) =>
                        setPropertyLinks((prev) =>
                          prev.map((pl) =>
                            pl.propertyId === p.id ? { ...pl, travelTimeOverride: e.target.value } : pl
                          )
                        )
                      }
                      className={adminInputClass}
                    />
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </FormSection>

      {mode === "edit" && initialExperience && isSuperAdmin && (
        <div className="flex gap-2">
          {initialExperience.status !== "archived" ? (
            <button
              type="button"
              onClick={async () => {
                const r = await setExperienceStatusAction(initialExperience.id, "archived");
                if (r.ok) {
                  pushToast({ tone: "success", title: "Experience archived" });
                } else {
                  pushToast({ tone: "error", title: "Failed", description: r.error });
                }
              }}
              className={adminDangerBtnClass}
            >
              <Archive className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Archive Experience</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={async () => {
                const r = await setExperienceStatusAction(initialExperience.id, "draft");
                if (r.ok) {
                  pushToast({ tone: "success", title: "Restored to draft" });
                }
              }}
              className={adminSecondaryBtnClass}
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Restore to Draft</span>
            </button>
          )}
        </div>
      )}

      {properties[0] && (
        <MediaPickerModal
          open={pickerOpen}
          propertyId={properties[0].id}
          assets={assets}
          selectedIds={mediaAssetId ? [mediaAssetId] : []}
          onClose={() => setPickerOpen(false)}
          onAssetUploaded={(a) => setAssets((prev) => [a, ...prev])}
          onSelect={(chosen) => {
            if (chosen[0]) {
              const pickedAsset = chosen[0];
              setAssets((prev) =>
                prev.some((a) => a.id === pickedAsset.id)
                  ? prev
                  : [pickedAsset, ...prev]
              );
              setMediaAssetId(pickedAsset.id);
            }
          }}
        />
      )}
    </div>
  );
}
