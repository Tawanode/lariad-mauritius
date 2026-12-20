"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { FilePlus2 } from "lucide-react";
import { createCmsPageAction } from "@/app/(admin)/admin/pages/actions";
import { isReservedPublicSlug } from "@/lib/cms/registry";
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

export function NewPageClient({
  properties,
  rooms,
}: {
  properties: Array<{ id: string; name: string }>;
  rooms: Array<{ id: string; name: string; propertyId: string }>;
}) {
  const router = useRouter();
  const { pushToast } = useToast();
  const [title, setTitle] = useState("");
  const [slug, setSlug] = useState("");
  const [pageType, setPageType] = useState<
    "custom" | "property_detail_template" | "property_rooms_template" | "room_detail_template"
  >("custom");
  const [propertyId, setPropertyId] = useState("");
  const [roomCategoryId, setRoomCategoryId] = useState("");
  const [seoTitle, setSeoTitle] = useState("");
  const [seoDescription, setSeoDescription] = useState("");
  const [busy, setBusy] = useState(false);

  const autoSlug = (val: string) =>
    val
      .toLowerCase()
      .replace(/[^a-z0-9\s-]/g, "")
      .trim()
      .replace(/\s+/g, "-")
      .replace(/-+/g, "-");

  const slugReserved = pageType === "custom" && slug.trim() !== "" && isReservedPublicSlug(slug);

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    const res = await createCmsPageAction({
      title,
      slug,
      pageType,
      propertyId: propertyId || undefined,
      roomCategoryId: roomCategoryId || undefined,
      seoTitle: seoTitle || undefined,
      seoDescription: seoDescription || undefined,
    });
    setBusy(false);
    if (!res.ok) {
      pushToast({ tone: "error", title: "Could not create page", description: res.error });
      return;
    }
    pushToast({ tone: "success", title: "Draft page created" });
    router.push(`/admin/pages/${res.data.id}`);
  };

  return (
    <div className="max-w-3xl space-y-5">
      <PageHeader
        breadcrumbs={[
          { label: "Dashboard", href: "/admin" },
          { label: "Website Pages", href: "/admin/pages" },
          { label: "New Page" },
        ]}
        title="Create Page or Template Override"
        subtitle="New pages start as private drafts and are not accessible publicly or added to the sitemap until published."
      />

      <form onSubmit={onSubmit} className="space-y-5">
        <FormSection title="Page Details">
          <FormField label="Page Type" htmlFor="new-page-type" required>
            <select
              id="new-page-type"
              name="pageType"
              value={pageType}
              onChange={(e) => setPageType(e.target.value as typeof pageType)}
              className={adminSelectClass}
            >
              <option value="custom">Custom Public Page (/your-slug)</option>
              <option value="property_detail_template">Property Detail Template Override</option>
              <option value="property_rooms_template">Property Rooms Listing Template Override</option>
              <option value="room_detail_template">Room Detail Template Override</option>
            </select>
          </FormField>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <FormField label="Page Title" htmlFor="new-page-title" required>
              <input
                id="new-page-title"
                name="title"
                required
                value={title}
                onChange={(e) => {
                  setTitle(e.target.value);
                  if (!slug) setSlug(autoSlug(e.target.value));
                }}
                placeholder="e.g. Airport Arrival Guide"
                className={adminInputClass}
              />
            </FormField>
            <FormField
              label="URL Slug"
              htmlFor="new-page-slug"
              required
              error={slugReserved ? `"${slug}" is reserved by the website and cannot be used.` : undefined}
              hint="Lowercase letters, numbers, and hyphens only."
            >
              <input
                id="new-page-slug"
                name="slug"
                required
                value={slug}
                onChange={(e) => setSlug(autoSlug(e.target.value))}
                placeholder="arrival-guide"
                className={adminInputClass}
              />
            </FormField>
          </div>

          {(pageType === "custom" ||
            pageType === "property_detail_template" ||
            pageType === "property_rooms_template") && (
            <FormField
              label="Associated Property"
              htmlFor="new-page-property"
              required={pageType !== "custom"}
            >
              <select
                id="new-page-property"
                name="propertyId"
                required={pageType !== "custom"}
                value={propertyId}
                onChange={(e) => setPropertyId(e.target.value)}
                className={adminSelectClass}
              >
                <option value="">Global (no specific property)</option>
                {properties.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name}
                  </option>
                ))}
              </select>
            </FormField>
          )}

          {pageType === "room_detail_template" && (
            <FormField label="Accommodation Category" htmlFor="new-page-room" required>
              <select
                id="new-page-room"
                name="roomCategoryId"
                required
                value={roomCategoryId}
                onChange={(e) => {
                  setRoomCategoryId(e.target.value);
                  const room = rooms.find((r) => r.id === e.target.value);
                  if (room) setPropertyId(room.propertyId);
                }}
                className={adminSelectClass}
              >
                <option value="">Select accommodation…</option>
                {rooms.map((r) => (
                  <option key={r.id} value={r.id}>
                    {r.name}
                  </option>
                ))}
              </select>
            </FormField>
          )}
        </FormSection>

        <FormSection title="Initial SEO Metadata (Optional)">
          <FormField label="SEO Title" htmlFor="new-page-seo-title">
            <input
              id="new-page-seo-title"
              name="seoTitle"
              value={seoTitle}
              onChange={(e) => setSeoTitle(e.target.value)}
              placeholder="Defaults to page title"
              className={adminInputClass}
            />
          </FormField>
          <FormField label="Meta Description" htmlFor="new-page-seo-desc">
            <textarea
              id="new-page-seo-desc"
              name="seoDescription"
              rows={3}
              value={seoDescription}
              onChange={(e) => setSeoDescription(e.target.value)}
              className={adminTextareaClass}
            />
          </FormField>
        </FormSection>

        <div className="flex items-center justify-end gap-3">
          <Link href="/admin/pages" className={adminSecondaryBtnClass}>
            Cancel
          </Link>
          <button
            type="submit"
            disabled={busy || slugReserved}
            className={adminPrimaryBtnClass}
          >
            <FilePlus2 className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{busy ? "Creating…" : "Create Draft Page"}</span>
          </button>
        </div>
      </form>
    </div>
  );
}
