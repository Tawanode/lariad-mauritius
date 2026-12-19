"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Save } from "lucide-react";
import type { AdminPropertyListItem } from "@/lib/admin/types";
import { slugify } from "@/lib/admin/validation";
import { createRoomCategoryAction } from "@/app/(admin)/admin/rooms/actions";
import { PageHeader } from "@/components/admin/ui/PageHeader";
import {
  ErrorBanner,
  FormField,
  FormSection,
  adminInputClass,
  adminPrimaryBtnClass,
  adminSelectClass,
  adminTextareaClass,
} from "@/components/admin/ui/FormPrimitives";
import { useToast } from "@/components/admin/ui/ToastProvider";

interface RoomCreateFormProps {
  properties: AdminPropertyListItem[];
  defaultPropertyId?: string;
}

export function RoomCreateForm({
  properties,
  defaultPropertyId,
}: RoomCreateFormProps) {
  const router = useRouter();
  const { pushToast } = useToast();

  const [propertyId, setPropertyId] = useState(
    defaultPropertyId && properties.some((p) => p.id === defaultPropertyId)
      ? defaultPropertyId
      : properties[0]?.id ?? ""
  );
  const [name, setName] = useState("");
  const [slug, setSlug] = useState("");
  const [slugTouched, setSlugTouched] = useState(false);
  const [categoryLabel, setCategoryLabel] = useState("");
  const [maxGuests, setMaxGuests] = useState(2);
  const [maxAdults, setMaxAdults] = useState<string>("");
  const [maxChildren, setMaxChildren] = useState<string>("");
  const [bedroomCount, setBedroomCount] = useState<string>("");
  const [bathroomCount, setBathroomCount] = useState<string>("");
  const [bedConfiguration, setBedConfiguration] = useState("");
  const [sizeSqm, setSizeSqm] = useState<string>("");
  const [shortDescription, setShortDescription] = useState("");
  const [fullDescription, setFullDescription] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setFieldErrors({});
    setSubmitting(true);

    const res = await createRoomCategoryAction({
      propertyId,
      name: name.trim(),
      slug: (slug || slugify(name)).trim(),
      categoryLabel: categoryLabel.trim() || null,
      shortDescription: shortDescription.trim() || null,
      fullDescription: fullDescription.trim() || null,
      maxGuests: Number(maxGuests),
      maxAdults: maxAdults === "" ? null : Number(maxAdults),
      maxChildren: maxChildren === "" ? null : Number(maxChildren),
      bedroomCount: bedroomCount === "" ? null : Number(bedroomCount),
      bathroomCount: bathroomCount === "" ? null : Number(bathroomCount),
      bedConfiguration: bedConfiguration.trim() || null,
      sizeSqm: sizeSqm === "" ? null : Number(sizeSqm),
      sortOrder: 0,
      heroMediaId: null,
      amenityIds: [],
      gallery: [],
      seo: {
        title: null,
        description: null,
        canonicalPath: null,
        ogMediaId: null,
        noindex: false,
      },
    });

    setSubmitting(false);

    if (!res.ok) {
      setError(res.error ?? "Failed to create accommodation.");
      setFieldErrors(res.fieldErrors ?? {});
      return;
    }

    pushToast({
      tone: "success",
      title: "Accommodation created",
      description: "Saved as a private draft. Add images and amenities next.",
    });
    router.push(`/admin/rooms/${res.data?.id}`);
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-5 max-w-3xl">
      <PageHeader
        breadcrumbs={[
          { label: "Dashboard", href: "/admin" },
          { label: "Accommodation", href: "/admin/rooms" },
          { label: "Add Accommodation" },
        ]}
        title="Add Accommodation Category"
        subtitle="Saved as a private draft until verified and published. Physical bookable units are created separately."
      />

      {error && <ErrorBanner message={error} />}

      <FormSection title="Accommodation Details">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <FormField label="Property" htmlFor="r-prop" required>
            <select
              id="r-prop"
              value={propertyId}
              onChange={(e) => setPropertyId(e.target.value)}
              className={adminSelectClass}
            >
              {properties.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}
                </option>
              ))}
            </select>
          </FormField>

          <FormField label="Category Label" htmlFor="r-label">
            <input
              id="r-label"
              value={categoryLabel}
              onChange={(e) => setCategoryLabel(e.target.value)}
              placeholder="e.g., Studio, Suite, Villa"
              className={adminInputClass}
            />
          </FormField>

          <FormField label="Accommodation Name" htmlFor="r-name" required error={fieldErrors.name}>
            <input
              id="r-name"
              required
              value={name}
              onChange={(e) => {
                setName(e.target.value);
                if (!slugTouched) setSlug(slugify(e.target.value));
              }}
              placeholder="e.g., Lagoon View Studio"
              className={adminInputClass}
            />
          </FormField>

          <FormField label="URL Slug" htmlFor="r-slug" required error={fieldErrors.slug}>
            <input
              id="r-slug"
              required
              value={slug}
              onChange={(e) => {
                setSlugTouched(true);
                setSlug(slugify(e.target.value));
              }}
              placeholder="lagoon-view-studio"
              className={adminInputClass}
            />
          </FormField>

          <FormField label="Maximum Guests" htmlFor="r-guests" required error={fieldErrors.maxGuests}>
            <input
              id="r-guests"
              type="number"
              min={1}
              max={30}
              required
              value={maxGuests}
              onChange={(e) => setMaxGuests(Number(e.target.value))}
              className={adminInputClass}
            />
          </FormField>

          <FormField label="Bed Configuration" htmlFor="r-beds">
            <input
              id="r-beds"
              value={bedConfiguration}
              onChange={(e) => setBedConfiguration(e.target.value)}
              placeholder="e.g., 1 Double Bed"
              className={adminInputClass}
            />
          </FormField>

          <div className="grid grid-cols-2 gap-2">
            <FormField label="Max Adults" htmlFor="r-adults" error={fieldErrors.maxAdults}>
              <input
                id="r-adults"
                type="number"
                min={1}
                max={30}
                value={maxAdults}
                onChange={(e) => setMaxAdults(e.target.value)}
                className={adminInputClass}
              />
            </FormField>
            <FormField label="Max Children" htmlFor="r-children" error={fieldErrors.maxChildren}>
              <input
                id="r-children"
                type="number"
                min={0}
                max={20}
                value={maxChildren}
                onChange={(e) => setMaxChildren(e.target.value)}
                className={adminInputClass}
              />
            </FormField>
          </div>

          <div className="grid grid-cols-3 gap-2">
            <FormField label="Bedrooms" htmlFor="r-br">
              <input
                id="r-br"
                type="number"
                min={0}
                value={bedroomCount}
                onChange={(e) => setBedroomCount(e.target.value)}
                className={adminInputClass}
              />
            </FormField>
            <FormField label="Bathrooms" htmlFor="r-ba">
              <input
                id="r-ba"
                type="number"
                min={0}
                step="0.5"
                value={bathroomCount}
                onChange={(e) => setBathroomCount(e.target.value)}
                className={adminInputClass}
              />
            </FormField>
            <FormField label="Area (m²)" htmlFor="r-sqm">
              <input
                id="r-sqm"
                type="number"
                min={1}
                step="any"
                value={sizeSqm}
                onChange={(e) => setSizeSqm(e.target.value)}
                className={adminInputClass}
              />
            </FormField>
          </div>
        </div>

        <FormField label="Short Description" htmlFor="r-short">
          <textarea
            id="r-short"
            rows={2}
            value={shortDescription}
            onChange={(e) => setShortDescription(e.target.value)}
            className={adminTextareaClass}
          />
        </FormField>

        <FormField label="Detailed Description" htmlFor="r-full">
          <textarea
            id="r-full"
            rows={4}
            value={fullDescription}
            onChange={(e) => setFullDescription(e.target.value)}
            className={adminTextareaClass}
          />
        </FormField>

        <div className="flex justify-end">
          <button type="submit" disabled={submitting} className={adminPrimaryBtnClass}>
            <Save className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{submitting ? "Creating…" : "Create Draft Accommodation"}</span>
          </button>
        </div>
      </FormSection>
    </form>
  );
}
