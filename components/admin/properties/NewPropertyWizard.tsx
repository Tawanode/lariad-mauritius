"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowLeft, ArrowRight, Check, Save, Send } from "lucide-react";
import type { AdminCatalogAmenity } from "@/lib/admin/types";
import { slugify, type PropertyDraftInput } from "@/lib/admin/validation";
import { createPropertyAction } from "@/app/(admin)/admin/properties/actions";
import { PageHeader } from "@/components/admin/ui/PageHeader";
import {
  FormField,
  FormSection,
  adminInputClass,
  adminPrimaryBtnClass,
  adminSecondaryBtnClass,
  adminSelectClass,
  adminTextareaClass,
  ErrorBanner,
} from "@/components/admin/ui/FormPrimitives";
import { useToast } from "@/components/admin/ui/ToastProvider";

const STEPS = [
  { id: 1, title: "General" },
  { id: 2, title: "Location & Contact" },
  { id: 3, title: "Amenities" },
  { id: 4, title: "Policies & Review" },
] as const;

interface NewPropertyWizardProps {
  amenities: AdminCatalogAmenity[];
  canPublish: boolean;
}

export function NewPropertyWizard({
  amenities,
  canPublish,
}: NewPropertyWizardProps) {
  const router = useRouter();
  const { pushToast } = useToast();

  const [step, setStep] = useState<number>(1);
  const [slugTouched, setSlugTouched] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});

  const [name, setName] = useState("");
  const [slug, setSlug] = useState("");
  const [legalName, setLegalName] = useState("");
  const [licenceNumber, setLicenceNumber] = useState("");
  const [classification, setClassification] = useState("");
  const [shortDescription, setShortDescription] = useState("");
  const [fullDescription, setFullDescription] = useState("");
  const [timezone, setTimezone] = useState("Pacific/Tahiti");
  const [currency, setCurrency] = useState("XPF");
  const [defaultLocale, setDefaultLocale] = useState<"en" | "fr">("en");

  const [addressLine, setAddressLine] = useState("");
  const [island, setIsland] = useState("Tahiti");
  const [city, setCity] = useState("");
  const [region, setRegion] = useState("French Polynesia");
  const [postalCode, setPostalCode] = useState("");
  const [countryCode, setCountryCode] = useState("PF");
  const [phone, setPhone] = useState("");
  const [whatsapp, setWhatsapp] = useState("");
  const [email, setEmail] = useState("");
  const [mapsUrl, setMapsUrl] = useState("");

  const [selectedAmenities, setSelectedAmenities] = useState<string[]>([]);
  const [checkInPolicy, setCheckInPolicy] = useState("");
  const [checkOutPolicy, setCheckOutPolicy] = useState("");

  const toggleAmenity = (id: string) => {
    setSelectedAmenities((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const buildPayload = (): PropertyDraftInput => {
    const contacts: PropertyDraftInput["contacts"] = [];
    if (phone.trim()) {
      contacts.push({
        contactType: "phone",
        label: "Phone",
        value: phone.trim(),
        isPublic: true,
        isPrimary: true,
        sortOrder: 0,
      });
    }
    if (whatsapp.trim()) {
      contacts.push({
        contactType: "whatsapp",
        label: "WhatsApp",
        value: whatsapp.trim(),
        isPublic: true,
        isPrimary: false,
        sortOrder: 1,
      });
    }
    if (email.trim()) {
      contacts.push({
        contactType: "email",
        label: "Email",
        value: email.trim(),
        isPublic: true,
        isPrimary: false,
        sortOrder: 2,
      });
    }

    const policies: PropertyDraftInput["policies"] = [];
    if (checkInPolicy.trim()) {
      policies.push({
        categoryKey: "check_in",
        title: "Check-in",
        description: checkInPolicy.trim(),
        iconKey: null,
        sortOrder: 0,
        status: "published",
      });
    }
    if (checkOutPolicy.trim()) {
      policies.push({
        categoryKey: "check_out",
        title: "Check-out",
        description: checkOutPolicy.trim(),
        iconKey: null,
        sortOrder: 1,
        status: "published",
      });
    }

    return {
      name: name.trim(),
      slug: (slug || slugify(name)).trim(),
      legalName: legalName.trim() || null,
      licenceNumber: licenceNumber.trim() || null,
      propertyClassification: classification.trim() || null,
      isPrimary: false,
      timezone,
      currency: currency.toUpperCase(),
      defaultLocale,
      languages: ["en", "fr"],
      shortDescription: shortDescription.trim() || null,
      fullDescription: fullDescription.trim() || null,
      addressLine: addressLine.trim() || null,
      island: island.trim() || null,
      city: city.trim() || null,
      region: region.trim() || null,
      postalCode: postalCode.trim() || null,
      countryCode: countryCode.toUpperCase(),
      latitude: null,
      longitude: null,
      googleMapsUrl: mapsUrl.trim() || null,
      googleMapsEmbedUrl: null,
      checkInPolicy: checkInPolicy.trim() || null,
      checkOutPolicy: checkOutPolicy.trim() || null,
      heroMediaId: null,
      ogMediaId: null,
      contacts,
      policies,
      amenityIds: selectedAmenities,
      experienceIds: [],
      gallery: [],
      seo: {
        title: name.trim() ? `${name.trim()} | Tahiti` : null,
        description: shortDescription.trim() || null,
        canonicalPath: null,
        ogMediaId: null,
        noindex: false,
      },
    };
  };

  const handleSubmit = async (publishImmediately: boolean) => {
    setError(null);
    setFieldErrors({});
    setSubmitting(true);

    const res = await createPropertyAction(buildPayload(), {
      publishImmediately,
    });

    setSubmitting(false);

    if (!res.ok) {
      setError(res.error ?? "Failed to create property.");
      setFieldErrors(res.fieldErrors ?? {});
      if (res.fieldErrors?.name || res.fieldErrors?.slug) setStep(1);
      return;
    }

    pushToast({
      tone: res.error ? "info" : "success",
      title:
        res.data?.status === "published"
          ? "Property created and published"
          : "Draft property created",
      description: res.error ?? "You can now upload photographs and add rooms.",
    });

    router.push(`/admin/properties/${res.data?.id}`);
  };

  return (
    <div className="space-y-6 max-w-4xl">
      <PageHeader
        breadcrumbs={[
          { label: "Dashboard", href: "/admin" },
          { label: "Properties", href: "/admin/properties" },
          { label: "Add Property" },
        ]}
        title="Add New Property"
        subtitle="Save as a draft at any time. Photographs and accommodations can be added inside the full editor."
      />

      {/* Stepper */}
      <ol className="grid grid-cols-2 sm:grid-cols-4 gap-2">
        {STEPS.map((s) => {
          const active = step === s.id;
          const complete = step > s.id;
          return (
            <li key={s.id}>
              <button
                type="button"
                onClick={() => setStep(s.id)}
                className={`w-full flex items-center gap-2 rounded-[4px] border px-3 py-2.5 text-left text-xs font-semibold transition-colors cursor-pointer ${
                  active
                    ? "border-[#263E32] bg-[#263E32] text-[#F8F5EE]"
                    : complete
                      ? "border-[#263E32]/30 bg-white text-[#263E32]"
                      : "border-[#E6D4B7] bg-white text-[#62685F]"
                }`}
              >
                <span
                  className={`flex h-5 w-5 items-center justify-center rounded-full text-[10px] shrink-0 ${
                    active
                      ? "bg-[#E6D4B7] text-[#263E32]"
                      : complete
                        ? "bg-[#263E32]/15 text-[#263E32]"
                        : "bg-[#F8F5EE] text-[#62685F]"
                  }`}
                >
                  {complete ? <Check className="h-3 w-3" aria-hidden="true" /> : s.id}
                </span>
                <span className="truncate">{s.title}</span>
              </button>
            </li>
          );
        })}
      </ol>

      {error && <ErrorBanner message={error} />}

      {step === 1 && (
        <FormSection
          title="1. General Information"
          description="Basic property identity and future public URL."
        >
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <FormField label="Property Name" htmlFor="prop-name" required error={fieldErrors.name}>
              <input
                id="prop-name"
                value={name}
                onChange={(e) => {
                  const val = e.target.value;
                  setName(val);
                  if (!slugTouched) setSlug(slugify(val));
                }}
                placeholder="e.g., Villa Vanille Moorea"
                className={adminInputClass}
              />
            </FormField>

            <FormField
              label="URL Slug"
              htmlFor="prop-slug"
              required
              hint={`Future URL: /properties/${slug || "your-property-slug"}`}
              error={fieldErrors.slug}
            >
              <input
                id="prop-slug"
                value={slug}
                onChange={(e) => {
                  setSlugTouched(true);
                  setSlug(slugify(e.target.value));
                }}
                placeholder="villa-vanille-moorea"
                className={adminInputClass}
              />
            </FormField>

            <FormField label="Legal Business Name" htmlFor="prop-legal">
              <input
                id="prop-legal"
                value={legalName}
                onChange={(e) => setLegalName(e.target.value)}
                className={adminInputClass}
              />
            </FormField>

            <FormField label="Tourism Licence Number" htmlFor="prop-licence">
              <input
                id="prop-licence"
                value={licenceNumber}
                onChange={(e) => setLicenceNumber(e.target.value)}
                placeholder="Optional"
                className={adminInputClass}
              />
            </FormField>

            <FormField label="Property Classification" htmlFor="prop-class">
              <input
                id="prop-class"
                value={classification}
                onChange={(e) => setClassification(e.target.value)}
                placeholder="e.g., Self-Catering Apartments"
                className={adminInputClass}
              />
            </FormField>

            <div className="grid grid-cols-3 gap-2">
              <FormField label="Currency" htmlFor="prop-currency">
                <input
                  id="prop-currency"
                  maxLength={3}
                  value={currency}
                  onChange={(e) => setCurrency(e.target.value.toUpperCase())}
                  className={adminInputClass}
                />
              </FormField>
              <FormField label="Language" htmlFor="prop-locale">
                <select
                  id="prop-locale"
                  value={defaultLocale}
                  onChange={(e) => setDefaultLocale(e.target.value as "en" | "fr")}
                  className={adminSelectClass}
                >
                  <option value="en">EN</option>
                  <option value="fr">FR</option>
                </select>
              </FormField>
              <FormField label="Timezone" htmlFor="prop-tz">
                <input
                  id="prop-tz"
                  value={timezone}
                  onChange={(e) => setTimezone(e.target.value)}
                  className={adminInputClass}
                />
              </FormField>
            </div>
          </div>

          <FormField
            label="Short Description"
            htmlFor="prop-short"
            hint="Used on portfolio cards and previews (max 400 characters)."
          >
            <textarea
              id="prop-short"
              rows={2}
              value={shortDescription}
              onChange={(e) => setShortDescription(e.target.value)}
              className={adminTextareaClass}
            />
          </FormField>

          <FormField label="Detailed Description" htmlFor="prop-full">
            <textarea
              id="prop-full"
              rows={4}
              value={fullDescription}
              onChange={(e) => setFullDescription(e.target.value)}
              className={adminTextareaClass}
            />
          </FormField>
        </FormSection>
      )}

      {step === 2 && (
        <FormSection
          title="2. Location & Contact"
          description="Only enter verified addresses and contact details. Smoobu is not required."
        >
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <FormField label="Street Address" htmlFor="prop-address">
              <input
                id="prop-address"
                value={addressLine}
                onChange={(e) => setAddressLine(e.target.value)}
                className={adminInputClass}
              />
            </FormField>
            <FormField label="Island" htmlFor="prop-island">
              <input
                id="prop-island"
                value={island}
                onChange={(e) => setIsland(e.target.value)}
                placeholder="Tahiti, Moorea…"
                className={adminInputClass}
              />
            </FormField>
            <FormField label="City / Commune" htmlFor="prop-city">
              <input
                id="prop-city"
                value={city}
                onChange={(e) => setCity(e.target.value)}
                className={adminInputClass}
              />
            </FormField>
            <FormField label="Postal Code" htmlFor="prop-postal">
              <input
                id="prop-postal"
                value={postalCode}
                onChange={(e) => setPostalCode(e.target.value)}
                className={adminInputClass}
              />
            </FormField>
            <FormField label="Region" htmlFor="prop-region">
              <input
                id="prop-region"
                value={region}
                onChange={(e) => setRegion(e.target.value)}
                className={adminInputClass}
              />
            </FormField>
            <FormField label="Country Code (ISO-2)" htmlFor="prop-country">
              <input
                id="prop-country"
                maxLength={2}
                value={countryCode}
                onChange={(e) => setCountryCode(e.target.value.toUpperCase())}
                className={adminInputClass}
              />
            </FormField>
            <FormField label="Phone" htmlFor="prop-phone" error={fieldErrors["contacts.0.value"]}>
              <input
                id="prop-phone"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="+689 89 00 00 00"
                className={adminInputClass}
              />
            </FormField>
            <FormField label="WhatsApp" htmlFor="prop-wa">
              <input
                id="prop-wa"
                value={whatsapp}
                onChange={(e) => setWhatsapp(e.target.value)}
                placeholder="+689 89 00 00 00 or https://wa.me/…"
                className={adminInputClass}
              />
            </FormField>
            <FormField label="Email Address" htmlFor="prop-email">
              <input
                id="prop-email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className={adminInputClass}
              />
            </FormField>
            <FormField label="Google Maps Directions URL" htmlFor="prop-maps" error={fieldErrors.googleMapsUrl}>
              <input
                id="prop-maps"
                value={mapsUrl}
                onChange={(e) => setMapsUrl(e.target.value)}
                placeholder="https://maps.google.com/…"
                className={adminInputClass}
              />
            </FormField>
          </div>
        </FormSection>
      )}

      {step === 3 && (
        <FormSection
          title="3. Amenities"
          description="Select amenities from the shared catalogue. You can upload and assign photographs right after saving the draft."
        >
          {amenities.length === 0 ? (
            <p className="text-xs text-[#62685F]">No amenities available in the catalogue.</p>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2">
              {amenities.map((a) => {
                const checked = selectedAmenities.includes(a.id);
                return (
                  <label
                    key={a.id}
                    className={`flex items-center gap-2.5 rounded-[4px] border px-3 py-2 text-xs cursor-pointer transition-colors ${
                      checked
                        ? "border-[#263E32] bg-[#263E32]/[0.06] text-[#232923] font-medium"
                        : "border-[#E6D4B7] bg-white text-[#62685F] hover:border-[#263E32]/40"
                    }`}
                  >
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() => toggleAmenity(a.id)}
                      className="accent-[#263E32]"
                    />
                    <span className="truncate">{a.name}</span>
                  </label>
                );
              })}
            </div>
          )}
        </FormSection>
      )}

      {step === 4 && (
        <FormSection
          title="4. Policies & Review"
          description="Review your new property before saving it as a private draft."
        >
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <FormField label="Check-in Policy" htmlFor="prop-checkin">
              <input
                id="prop-checkin"
                value={checkInPolicy}
                onChange={(e) => setCheckInPolicy(e.target.value)}
                placeholder="e.g., Flexible — on request"
                className={adminInputClass}
              />
            </FormField>
            <FormField label="Check-out Policy" htmlFor="prop-checkout">
              <input
                id="prop-checkout"
                value={checkOutPolicy}
                onChange={(e) => setCheckOutPolicy(e.target.value)}
                placeholder="e.g., By 11:00"
                className={adminInputClass}
              />
            </FormField>
          </div>

          <div className="rounded-[4px] border border-[#E6D4B7] bg-[#F8F5EE]/60 p-4 text-xs space-y-1.5">
            <p className="font-semibold text-[#232923]">Summary</p>
            <p className="text-[#62685F]">
              Name: <span className="text-[#232923] font-medium">{name || "Not set"}</span>
            </p>
            <p className="text-[#62685F]">
              Public URL:{" "}
              <span className="text-[#232923] font-medium">
                /properties/{slug || slugify(name) || "—"}
              </span>
            </p>
            <p className="text-[#62685F]">
              Booking Mode: <span className="text-[#232923] font-medium">Enquiry Only</span>
            </p>
            <p className="text-[#62685F]">
              Amenities selected:{" "}
              <span className="text-[#232923] font-medium">{selectedAmenities.length}</span>
            </p>
          </div>
        </FormSection>
      )}

      {/* Navigation & Save Actions */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-2">
        <button
          type="button"
          disabled={step === 1}
          onClick={() => setStep((s) => Math.max(1, s - 1))}
          className={adminSecondaryBtnClass}
        >
          <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Previous</span>
        </button>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            disabled={submitting || !name.trim()}
            onClick={() => void handleSubmit(false)}
            className={adminSecondaryBtnClass}
          >
            <Save className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{submitting ? "Saving…" : "Save as Draft"}</span>
          </button>

          {step < 4 ? (
            <button
              type="button"
              onClick={() => setStep((s) => Math.min(4, s + 1))}
              className={adminPrimaryBtnClass}
            >
              <span>Next Step</span>
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          ) : canPublish ? (
            <button
              type="button"
              disabled={submitting || !name.trim()}
              onClick={() => void handleSubmit(true)}
              className={adminPrimaryBtnClass}
            >
              <Send className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Save &amp; Publish</span>
            </button>
          ) : null}
        </div>
      </div>
    </div>
  );
}
