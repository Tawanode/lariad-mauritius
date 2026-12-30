"use client";

import { useMemo, useRef, useState } from "react";
import { usePathname, useSearchParams } from "next/navigation";
import {
  AlertCircle,
  ExternalLink,
  MessageCircle,
  Phone,
} from "lucide-react";
import { propertyDetails, rooms } from "@/data/content";
import { trackGaEvent } from "@/components/analytics/GoogleAnalytics";
import { extractLocaleFromPath, sanitizePagePath } from "@/lib/analytics/ga4";
import { getLocaleFromPathname } from "@/lib/i18n/config";
import {
  buildRoomOptionsFromData,
  buildWhatsAppEnquiry,
  getRoomOption,
  getTahitiTodayIso,
  resolvePropertyAndRoomSelection,
  validateContactEnquiry,
  type ContactEnquiryErrorField,
  type ContactEnquiryErrors,
  type ContactEnquiryInput,
  type EnquiryType,
  type PropertyEnquiryOption,
  type RoomOptionId,
} from "@/lib/contact-enquiry";

interface ContactEnquiryFormProps {
  initialTodayIso: string;
  properties?: PropertyEnquiryOption[];
}

interface PreparedState {
  url: string;
  popupBlocked: boolean;
  enquiryType: EnquiryType;
}

const ERROR_FIELD_IDS: Record<ContactEnquiryErrorField, string> = {
  fullName: "contact-full-name",
  email: "contact-email",
  phone: "contact-phone",
  roomId: "contact-room",
  checkIn: "contact-check-in",
  checkOut: "contact-check-out",
  guests: "contact-adults",
  message: "contact-message",
};

const INPUT_BASE_CLASS =
  "w-full h-12 rounded-[4px] border bg-[#F8F5EE]/55 px-3.5 font-button text-base text-[#232923] placeholder:text-[#62685F]/75 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#263E32] focus-visible:border-[#263E32]";

function localizeRoomOptionLabel(label: string, isFr: boolean): string {
  if (!isFr) return label;
  if (label.startsWith("Help Me Choose")) {
    return "Aidez-moi à choisir (pas encore décidé)";
  }
  return label
    .replace(/Ground Floor Apartment/gi, "Appartement rez-de-jardin")
    .replace(/Upstairs Apartment/gi, "Appartement à l'étage")
    .replace(/Ground Floor/gi, "Rez-de-jardin")
    .replace(/Upstairs/gi, "À l'étage")
    .replace(/up to (\d+) guests?/gi, "jusqu'à $1 personnes");
}

function localizeEnquiryError(message: string | undefined, isFr: boolean): string | undefined {
  if (!message || !isFr) return message;
  const exactMap: Record<string, string> = {
    "Please enter your full name.": "Veuillez saisir votre nom complet.",
    "Please enter a valid email address, or leave this field blank.":
      "Veuillez saisir une adresse e-mail valide ou laisser ce champ vide.",
    "Please enter a valid phone number, or leave this field blank.":
      "Veuillez saisir un numéro de téléphone valide ou laisser ce champ vide.",
    "Please select a check-in date to match your check-out date, or leave both blank if your dates are flexible.":
      "Veuillez sélectionner une date d'arrivée correspondant à votre départ, ou laisser les deux champs vides si vos dates sont flexibles.",
    "Please select a check-out date to match your check-in date, or leave both blank if your dates are flexible.":
      "Veuillez sélectionner une date de départ correspondant à votre arrivée, ou laisser les deux champs vides si vos dates sont flexibles.",
    "Check-in date cannot be in the past.":
      "La date d'arrivée ne peut pas être dans le passé.",
    "Check-out date must be after check-in date.":
      "La date de départ doit être postérieure à la date d'arrivée.",
    "Please enter your message so we know how to assist you.":
      "Veuillez saisir votre message afin que nous puissions vous répondre.",
  };
  if (exactMap[message]) return exactMap[message];
  const occupancyMatch = message.match(
    /accommodates up to (\d+) guests \(you selected (\d+)\)/i
  );
  if (occupancyMatch) {
    return `Cet appartement accueille jusqu'à ${occupancyMatch[1]} personnes (vous avez sélectionné ${occupancyMatch[2]}). Veuillez ajuster le nombre de voyageurs ou nous contacter directement.`;
  }
  return message;
}

export default function ContactEnquiryForm({
  initialTodayIso,
  properties: propOptionsInput,
}: ContactEnquiryFormProps) {
  const pathname = usePathname();
  const locale = getLocaleFromPathname(pathname);
  const isFr = locale === "fr";
  const searchParams = useSearchParams();
  const propertyOptions = useMemo<PropertyEnquiryOption[]>(() => {
    if (propOptionsInput && propOptionsInput.length > 0) {
      return propOptionsInput;
    }
    return [
      {
        slug: "lescale-vanille",
        name: "L'Escale Vanille",
        phone: propertyDetails.phone,
        phoneDigits: propertyDetails.phoneDigits,
        rooms: buildRoomOptionsFromData(rooms),
      },
    ];
  }, [propOptionsInput]);

  const initialSelection = useMemo(
    () =>
      resolvePropertyAndRoomSelection(
        propertyOptions,
        searchParams.get("property"),
        searchParams.get("room")
      ),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    []
  );

  const [enquiryType, setEnquiryType] =
    useState<EnquiryType>("accommodation");
  const [selectedPropertySlug, setSelectedPropertySlug] = useState<string>(
    initialSelection.propertySlug
  );
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [roomId, setRoomId] = useState<RoomOptionId>(initialSelection.roomId);
  const [todayIso, setTodayIso] = useState(initialTodayIso);
  const [checkIn, setCheckIn] = useState("");
  const [checkOut, setCheckOut] = useState("");
  const [adults, setAdults] = useState(2);
  const [childrenCount, setChildrenCount] = useState(0);
  const [message, setMessage] = useState("");

  const selectedProperty = useMemo(
    () =>
      propertyOptions.find((p) => p.slug === selectedPropertySlug) ??
      propertyOptions[0],
    [propertyOptions, selectedPropertySlug]
  );
  const roomOptions = selectedProperty.rooms;
  const hasMultipleProperties = propertyOptions.length >= 2;

  const [errors, setErrors] = useState<ContactEnquiryErrors>({});
  const [prepared, setPrepared] = useState<PreparedState | null>(null);
  const [isCooldown, setIsCooldown] = useState(false);

  const isOpeningRef = useRef(false);
  const hasStartedFormRef = useRef(false);
  const formRef = useRef<HTMLFormElement>(null);

  const handleFormFirstInteraction = () => {
    if (hasStartedFormRef.current) return;
    hasStartedFormRef.current = true;
    const currentPath = sanitizePagePath(window.location.pathname);
    trackGaEvent("enquiry_form_start", {
      language: extractLocaleFromPath(currentPath),
      page_path: currentPath,
      property_slug: selectedProperty.slug,
      ...(roomId && roomId !== "help-me-choose" ? { room_slug: roomId } : {}),
      enquiry_type: enquiryType,
      cta_placement: "contact_enquiry_form",
    });
  };

  const selectedRoom = getRoomOption(roomId, roomOptions);
  const totalGuests = adults + childrenCount;
  const exceedsOccupancy =
    enquiryType === "accommodation" && totalGuests > selectedRoom.maxGuests;

  const clearFieldError = (field: ContactEnquiryErrorField) => {
    setErrors((prev) => {
      if (!prev[field]) return prev;
      const next = { ...prev };
      delete next[field];
      return next;
    });
  };

  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (isOpeningRef.current) return;

    const input: ContactEnquiryInput = {
      enquiryType,
      fullName,
      email,
      phone,
      roomId,
      checkIn,
      checkOut,
      adults,
      children: childrenCount,
      message,
    };

    const currentTodayIso = getTahitiTodayIso();
    const validation = validateContactEnquiry(
      input,
      currentTodayIso,
      roomOptions
    );

    if (!validation.valid) {
      setErrors(validation.errors);
      setPrepared(null);

      const firstErrorField = (
        [
          "fullName",
          "email",
          "phone",
          "roomId",
          "checkIn",
          "checkOut",
          "guests",
          "message",
        ] as ContactEnquiryErrorField[]
      ).find((field) => validation.errors[field]);

      if (firstErrorField && formRef.current) {
        const element = formRef.current.querySelector<HTMLElement>(
          `#${ERROR_FIELD_IDS[firstErrorField]}`
        );
        element?.focus();
      }
      return;
    }

    setErrors({});
    isOpeningRef.current = true;
    setIsCooldown(true);

    const { url } = buildWhatsAppEnquiry(
      input,
      selectedProperty.phoneDigits,
      roomOptions,
      selectedProperty.name
    );

    const currentPath = sanitizePagePath(window.location.pathname);
    trackGaEvent("enquiry_submit", {
      language: extractLocaleFromPath(currentPath),
      page_path: currentPath,
      property_slug: selectedProperty.slug,
      ...(enquiryType === "accommodation" && roomId && roomId !== "help-me-choose"
        ? { room_slug: roomId }
        : {}),
      enquiry_type: enquiryType,
      cta_placement: "contact_enquiry_form",
    });

    const popup = window.open(url, "_blank", "noopener,noreferrer");
    setPrepared({
      url,
      popupBlocked: popup === null,
      enquiryType,
    });

    window.setTimeout(() => {
      isOpeningRef.current = false;
      setIsCooldown(false);
    }, 800);
  };

  const errorCount = Object.keys(errors).length;

  return (
    <div className="bg-white rounded-[6px] border border-[#E6D4B7]/85 p-6 sm:p-8 md:p-10">
      <form
        ref={formRef}
        onSubmit={handleSubmit}
        onFocusCapture={handleFormFirstInteraction}
        noValidate
        className="space-y-7"
      >
        {/* Enquiry Type Segmented Radio Group */}
        <fieldset className="space-y-2.5">
          <legend className="font-button text-sm font-medium text-[#232923]">
            {isFr ? "Type de demande" : "Enquiry Type"}
          </legend>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {(
              [
                {
                  value: "accommodation" as const,
                  title: isFr ? "Demande d'hébergement" : "Accommodation Enquiry",
                  description: isFr
                    ? "Dates, appartements et nombre de voyageurs"
                    : "Dates, apartments & guest count",
                },
                {
                  value: "general" as const,
                  title: isFr ? "Question générale" : "General Enquiry",
                  description: isFr
                    ? "Questions, parking ou informations d'arrivée"
                    : "Questions, parking or arrival info",
                },
              ] as const
            ).map((option) => {
              const checked = enquiryType === option.value;
              return (
                <label
                  key={option.value}
                  className={`flex items-start gap-3 rounded-[4px] border p-3.5 cursor-pointer transition-colors min-h-[56px] has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-[#263E32] has-[:focus-visible]:ring-offset-1 ${
                    checked
                      ? "border-[#263E32] bg-[#263E32]/[0.05]"
                      : "border-[#E6D4B7] bg-[#F8F5EE]/45 hover:border-[#263E32]/50"
                  }`}
                >
                  <input
                    type="radio"
                    name="enquiryType"
                    value={option.value}
                    checked={checked}
                    onChange={() => {
                      setEnquiryType(option.value);
                      setErrors({});
                      setPrepared(null);
                    }}
                    className="mt-1 h-4 w-4 accent-[#263E32] shrink-0 cursor-pointer"
                  />
                  <span>
                    <span className="block font-button text-sm font-semibold text-[#232923]">
                      {option.title}
                    </span>
                    <span className="block font-button text-xs text-[#62685F] mt-0.5">
                      {option.description}
                    </span>
                  </span>
                </label>
              );
            })}
          </div>
        </fieldset>

        {/* Accessible Validation Summary */}
        {errorCount > 0 && (
          <div
            role="alert"
            aria-live="assertive"
            className="flex items-start gap-2.5 rounded-[4px] border border-[#9E3A2A]/40 bg-[#9E3A2A]/[0.06] px-4 py-3 font-button text-sm text-[#6F2217]"
          >
            <AlertCircle
              className="w-4 h-4 shrink-0 mt-0.5 text-[#9E3A2A]"
              aria-hidden="true"
            />
            <p>
              {isFr
                ? `Veuillez vérifier ${
                    errorCount === 1
                      ? "le champ mis en évidence"
                      : `les ${errorCount} champs mis en évidence`
                  } avant de continuer vers WhatsApp.`
                : `Please review ${
                    errorCount === 1
                      ? "the highlighted field"
                      : `the ${errorCount} highlighted fields`
                  } before continuing to WhatsApp.`}
            </p>
          </div>
        )}

        {/* Group 1: Contact Information */}
        <div className="space-y-4">
          <h3 className="font-display text-[22px] sm:text-[24px] text-[#232923] font-normal border-b border-[#E6D4B7]/65 pb-2">
            {isFr ? "Vos coordonnées" : "Your Contact Details"}
          </h3>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-5">
            <div className="space-y-1.5 md:col-span-2">
              <label
                htmlFor="contact-full-name"
                className="block font-button text-[13px] sm:text-sm font-medium text-[#232923]"
              >
                {isFr ? "Nom complet" : "Full Name"}{" "}
                <span className="text-[#62685F] font-normal">
                  ({isFr ? "requis" : "required"})
                </span>
              </label>
              <input
                id="contact-full-name"
                name="fullName"
                type="text"
                autoComplete="name"
                required
                value={fullName}
                onChange={(e) => {
                  setFullName(e.target.value);
                  clearFieldError("fullName");
                }}
                aria-invalid={Boolean(errors.fullName)}
                aria-describedby={
                  errors.fullName ? "contact-full-name-error" : undefined
                }
                placeholder="Your full name"
                className={`${INPUT_BASE_CLASS} ${
                  errors.fullName ? "border-[#9E3A2A]" : "border-[#D9CEB8]"
                }`}
              />
              {errors.fullName && (
                <p
                  id="contact-full-name-error"
                  className="flex items-start gap-1.5 font-button text-xs sm:text-[13px] text-[#8A2C1E]"
                >
                  <AlertCircle
                    className="w-3.5 h-3.5 shrink-0 mt-0.5"
                    aria-hidden="true"
                  />
                  <span>{localizeEnquiryError(errors.fullName, isFr)}</span>
                </p>
              )}
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="contact-email"
                className="block font-button text-[13px] sm:text-sm font-medium text-[#232923]"
              >
                {isFr ? "Adresse e-mail" : "Email Address"}{" "}
                <span className="text-[#62685F] font-normal">
                  ({isFr ? "facultatif" : "optional"})
                </span>
              </label>
              <input
                id="contact-email"
                name="email"
                type="email"
                autoComplete="email"
                inputMode="email"
                value={email}
                onChange={(e) => {
                  setEmail(e.target.value);
                  clearFieldError("email");
                }}
                aria-invalid={Boolean(errors.email)}
                aria-describedby={
                  errors.email ? "contact-email-error" : undefined
                }
                placeholder="name@example.com"
                className={`${INPUT_BASE_CLASS} ${
                  errors.email ? "border-[#9E3A2A]" : "border-[#D9CEB8]"
                }`}
              />
              {errors.email && (
                <p
                  id="contact-email-error"
                  className="flex items-start gap-1.5 font-button text-xs sm:text-[13px] text-[#8A2C1E]"
                >
                  <AlertCircle
                    className="w-3.5 h-3.5 shrink-0 mt-0.5"
                    aria-hidden="true"
                  />
                  <span>{localizeEnquiryError(errors.email, isFr)}</span>
                </p>
              )}
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="contact-phone"
                className="block font-button text-[13px] sm:text-sm font-medium text-[#232923]"
              >
                {isFr ? "Numéro de téléphone" : "Phone Number"}{" "}
                <span className="text-[#62685F] font-normal">
                  ({isFr ? "facultatif" : "optional"})
                </span>
              </label>
              <input
                id="contact-phone"
                name="phone"
                type="tel"
                autoComplete="tel"
                inputMode="tel"
                value={phone}
                onChange={(e) => {
                  setPhone(e.target.value);
                  clearFieldError("phone");
                }}
                aria-invalid={Boolean(errors.phone)}
                aria-describedby={
                  errors.phone ? "contact-phone-error" : undefined
                }
                placeholder="Your phone number"
                className={`${INPUT_BASE_CLASS} ${
                  errors.phone ? "border-[#9E3A2A]" : "border-[#D9CEB8]"
                }`}
              />
              {errors.phone && (
                <p
                  id="contact-phone-error"
                  className="flex items-start gap-1.5 font-button text-xs sm:text-[13px] text-[#8A2C1E]"
                >
                  <AlertCircle
                    className="w-3.5 h-3.5 shrink-0 mt-0.5"
                    aria-hidden="true"
                  />
                  <span>{localizeEnquiryError(errors.phone, isFr)}</span>
                </p>
              )}
            </div>
          </div>
        </div>

        {/* Group 2: Accommodation Details (shown only for accommodation enquiries) */}
        {enquiryType === "accommodation" && (
          <div className="space-y-4">
            <h3 className="font-display text-[22px] sm:text-[24px] text-[#232923] font-normal border-b border-[#E6D4B7]/65 pb-2">
              {isFr ? "Détails du séjour" : "Stay Details"}
            </h3>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-5">
              {hasMultipleProperties && (
                <div className="space-y-1.5 md:col-span-2">
                  <label
                    htmlFor="contact-property"
                    className="block font-button text-[13px] sm:text-sm font-medium text-[#232923]"
                  >
                    Property
                  </label>
                  <select
                    id="contact-property"
                    name="propertySlug"
                    value={selectedPropertySlug}
                    onChange={(e) => {
                      const nextSlug = e.target.value;
                      setSelectedPropertySlug(nextSlug);
                      const nextProp = propertyOptions.find(
                        (p) => p.slug === nextSlug
                      );
                      if (
                        nextProp &&
                        !nextProp.rooms.some((r) => r.id === roomId)
                      ) {
                        setRoomId("help-me-choose");
                      }
                      clearFieldError("guests");
                      setPrepared(null);
                    }}
                    className={`${INPUT_BASE_CLASS} border-[#D9CEB8] pr-8`}
                  >
                    {propertyOptions.map((prop) => (
                      <option key={prop.slug} value={prop.slug}>
                        {prop.name}
                      </option>
                    ))}
                  </select>
                </div>
              )}

              <div className="space-y-1.5 md:col-span-2">
                <label
                  htmlFor="contact-room"
                  className="block font-button text-[13px] sm:text-sm font-medium text-[#232923]"
                >
                  {isFr ? "Appartement souhaité" : "Preferred Accommodation"}
                </label>
                <select
                  id="contact-room"
                  name="roomId"
                  value={roomId}
                  onChange={(e) => {
                    setRoomId(e.target.value as RoomOptionId);
                    clearFieldError("guests");
                  }}
                  className={`${INPUT_BASE_CLASS} border-[#D9CEB8] pr-8`}
                >
                  {roomOptions.map((option) => (
                    <option key={option.id} value={option.id}>
                      {localizeRoomOptionLabel(option.label, isFr)}
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-1.5">
                <label
                  htmlFor="contact-check-in"
                  className="block font-button text-[13px] sm:text-sm font-medium text-[#232923]"
                >
                  {isFr ? "Date d'arrivée" : "Check-in Date"}{" "}
                  <span className="text-[#62685F] font-normal">
                    ({isFr ? "facultatif" : "optional"})
                  </span>
                </label>
                <input
                  id="contact-check-in"
                  name="checkIn"
                  type="date"
                  min={todayIso}
                  onFocus={() => setTodayIso(getTahitiTodayIso())}
                  value={checkIn}
                  onChange={(e) => {
                    setCheckIn(e.target.value);
                    clearFieldError("checkIn");
                    clearFieldError("checkOut");
                  }}
                  aria-invalid={Boolean(errors.checkIn)}
                  aria-describedby={
                    errors.checkIn
                      ? "contact-check-in-error"
                      : "contact-dates-hint"
                  }
                  className={`${INPUT_BASE_CLASS} ${
                    errors.checkIn ? "border-[#9E3A2A]" : "border-[#D9CEB8]"
                  }`}
                />
                {errors.checkIn && (
                  <p
                    id="contact-check-in-error"
                    className="flex items-start gap-1.5 font-button text-xs sm:text-[13px] text-[#8A2C1E]"
                  >
                    <AlertCircle
                      className="w-3.5 h-3.5 shrink-0 mt-0.5"
                      aria-hidden="true"
                    />
                    <span>{localizeEnquiryError(errors.checkIn, isFr)}</span>
                  </p>
                )}
              </div>

              <div className="space-y-1.5">
                <label
                  htmlFor="contact-check-out"
                  className="block font-button text-[13px] sm:text-sm font-medium text-[#232923]"
                >
                  {isFr ? "Date de départ" : "Check-out Date"}{" "}
                  <span className="text-[#62685F] font-normal">
                    ({isFr ? "facultatif" : "optional"})
                  </span>
                </label>
                <input
                  id="contact-check-out"
                  name="checkOut"
                  type="date"
                  min={checkIn || todayIso}
                  onFocus={() => setTodayIso(getTahitiTodayIso())}
                  value={checkOut}
                  onChange={(e) => {
                    setCheckOut(e.target.value);
                    clearFieldError("checkOut");
                  }}
                  aria-invalid={Boolean(errors.checkOut)}
                  aria-describedby={
                    errors.checkOut
                      ? "contact-check-out-error"
                      : "contact-dates-hint"
                  }
                  className={`${INPUT_BASE_CLASS} ${
                    errors.checkOut ? "border-[#9E3A2A]" : "border-[#D9CEB8]"
                  }`}
                />
                {errors.checkOut && (
                  <p
                    id="contact-check-out-error"
                    className="flex items-start gap-1.5 font-button text-xs sm:text-[13px] text-[#8A2C1E]"
                  >
                    <AlertCircle
                      className="w-3.5 h-3.5 shrink-0 mt-0.5"
                      aria-hidden="true"
                    />
                    <span>{localizeEnquiryError(errors.checkOut, isFr)}</span>
                  </p>
                )}
              </div>

              <p
                id="contact-dates-hint"
                className="md:col-span-2 font-button text-xs text-[#62685F] -mt-1"
              >
                {isFr
                  ? "Laissez les deux champs de date vides si vos dates sont flexibles. Les disponibilités sont confirmées directement sur WhatsApp."
                  : "Leave both date fields blank if your travel dates are flexible. Availability is confirmed directly on WhatsApp."}
              </p>

              <div className="space-y-1.5">
                <label
                  htmlFor="contact-adults"
                  className="block font-button text-[13px] sm:text-sm font-medium text-[#232923]"
                >
                  {isFr ? "Adultes" : "Adults"}
                </label>
                <select
                  id="contact-adults"
                  name="adults"
                  value={adults}
                  onChange={(e) => {
                    setAdults(Number(e.target.value));
                    clearFieldError("guests");
                  }}
                  aria-invalid={Boolean(errors.guests || exceedsOccupancy)}
                  aria-describedby={
                    errors.guests || exceedsOccupancy
                      ? "contact-guests-status"
                      : undefined
                  }
                  className={`${INPUT_BASE_CLASS} ${
                    errors.guests || exceedsOccupancy
                      ? "border-[#9E3A2A]"
                      : "border-[#D9CEB8]"
                  }`}
                >
                  {[1, 2, 3, 4].map((count) => (
                    <option key={count} value={count}>
                      {count}{" "}
                      {isFr
                        ? count === 1
                          ? "adulte"
                          : "adultes"
                        : count === 1
                          ? "Adult"
                          : "Adults"}
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-1.5">
                <label
                  htmlFor="contact-children"
                  className="block font-button text-[13px] sm:text-sm font-medium text-[#232923]"
                >
                  {isFr ? "Enfants" : "Children"}
                </label>
                <select
                  id="contact-children"
                  name="children"
                  value={childrenCount}
                  onChange={(e) => {
                    setChildrenCount(Number(e.target.value));
                    clearFieldError("guests");
                  }}
                  aria-invalid={Boolean(errors.guests || exceedsOccupancy)}
                  aria-describedby={
                    errors.guests || exceedsOccupancy
                      ? "contact-guests-status"
                      : undefined
                  }
                  className={`${INPUT_BASE_CLASS} ${
                    errors.guests || exceedsOccupancy
                      ? "border-[#9E3A2A]"
                      : "border-[#D9CEB8]"
                  }`}
                >
                  {[0, 1, 2, 3].map((count) => (
                    <option key={count} value={count}>
                      {count}{" "}
                      {isFr
                        ? count === 1
                          ? "enfant"
                          : "enfants"
                        : count === 1
                          ? "Child"
                          : "Children"}
                    </option>
                  ))}
                </select>
              </div>

              {(errors.guests || exceedsOccupancy) && (
                <div
                  id="contact-guests-status"
                  role="status"
                  aria-live="polite"
                  className="md:col-span-2 flex items-start gap-2 rounded-[4px] border border-[#9E3A2A]/35 bg-[#9E3A2A]/[0.06] px-3.5 py-2.5 font-button text-xs sm:text-[13px] text-[#6F2217]"
                >
                  <AlertCircle
                    className="w-4 h-4 shrink-0 mt-0.5 text-[#9E3A2A]"
                    aria-hidden="true"
                  />
                  <span>
                    {localizeEnquiryError(errors.guests, isFr) ??
                      (isFr
                        ? `${selectedRoom.name} accueille jusqu'à ${selectedRoom.maxGuests} personnes (vous avez sélectionné ${totalGuests}). Veuillez ajuster le nombre de voyageurs ou nous contacter directement.`
                        : `The ${selectedRoom.name} accommodates up to ${selectedRoom.maxGuests} guests (you selected ${totalGuests}). Please adjust your guest count or contact us directly for assistance.`)}
                  </span>
                </div>
              )}
            </div>
          </div>
        )}

        {/* Group 3: Message */}
        <div className="space-y-1.5">
          <label
            htmlFor="contact-message"
            className="block font-button text-[13px] sm:text-sm font-medium text-[#232923]"
          >
            {enquiryType === "general"
              ? isFr
                ? "Votre message"
                : "Your Message"
              : isFr
                ? "Message ou demandes particulières"
                : "Message or Special Requests"}{" "}
            <span className="text-[#62685F] font-normal">
              (
              {enquiryType === "general"
                ? isFr
                  ? "requis"
                  : "required"
                : isFr
                  ? "facultatif"
                  : "optional"}
              )
            </span>
          </label>
          <textarea
            id="contact-message"
            name="message"
            rows={4}
            required={enquiryType === "general"}
            value={message}
            onChange={(e) => {
              setMessage(e.target.value);
              clearFieldError("message");
            }}
            aria-invalid={Boolean(errors.message)}
            aria-describedby={
              errors.message ? "contact-message-error" : undefined
            }
            placeholder={
              enquiryType === "general"
                ? "How can we help with your stay, arrival, or questions about Fa'a'ā?"
                : "Estimated arrival time, airport transfer enquiry, pet request, or questions..."
            }
            className={`w-full rounded-[4px] border bg-[#F8F5EE]/55 px-3.5 py-3 font-button text-base text-[#232923] placeholder:text-[#62685F]/75 leading-[1.6] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#263E32] focus-visible:border-[#263E32] ${
              errors.message ? "border-[#9E3A2A]" : "border-[#D9CEB8]"
            }`}
          />
          {errors.message && (
            <p
              id="contact-message-error"
              className="flex items-start gap-1.5 font-button text-xs sm:text-[13px] text-[#8A2C1E]"
            >
              <AlertCircle
                className="w-3.5 h-3.5 shrink-0 mt-0.5"
                aria-hidden="true"
              />
              <span>{localizeEnquiryError(errors.message, isFr)}</span>
            </p>
          )}
        </div>

        {/* Submit Action */}
        <div className="space-y-3 pt-1">
          <button
            type="submit"
            disabled={isCooldown}
            className="w-full sm:w-auto min-h-[50px] inline-flex items-center justify-center gap-2 rounded-[4px] bg-[#263E32] hover:bg-[#1C2F26] disabled:opacity-70 px-8 py-3.5 font-button text-xs sm:text-[13px] font-semibold uppercase tracking-[0.14em] text-[#F8F5EE] transition-colors duration-300 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#263E32] focus-visible:ring-offset-2"
          >
            <MessageCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>
              {isCooldown
                ? isFr
                  ? "Ouverture de WhatsApp…"
                  : "Opening WhatsApp…"
                : isFr
                  ? "Continuer sur WhatsApp"
                  : "Continue to WhatsApp"}
            </span>
          </button>

          <p className="font-button text-xs sm:text-[13px] text-[#62685F] leading-[1.6]">
            {isFr
              ? "Votre demande s'ouvrira dans WhatsApp afin que vous puissiez la relire et l'envoyer. L'envoi d'une demande ne confirme pas une réservation."
              : "Your enquiry will open in WhatsApp for you to review and send. Submitting an enquiry does not confirm a reservation."}
          </p>
        </div>

        {/* Honest Confirmation / Fallback Banner */}
        {prepared && (
          <div
            role="status"
            aria-live="polite"
            className="rounded-[6px] border border-[#263E32]/25 bg-[#F8F5EE] p-4 sm:p-5 space-y-3"
          >
            <p className="font-button text-sm font-medium text-[#232923]">
              {prepared.popupBlocked
                ? isFr
                  ? "Votre navigateur a bloqué la fenêtre WhatsApp."
                  : "Your browser blocked the WhatsApp window."
                : isFr
                  ? "Votre demande est prête à être relue dans WhatsApp."
                  : "Your enquiry is ready to review in WhatsApp."}
            </p>
            <p className="font-button text-xs sm:text-[13px] text-[#62685F] leading-[1.6]">
              {isFr
                ? "Aucun message n'a été envoyé automatiquement et cela ne crée pas de réservation confirmée. Utilisez le bouton ci-dessous pour ouvrir votre demande dans WhatsApp ou appelez-nous directement."
                : `No message has been sent automatically and this does not create a confirmed reservation. Use the button below to open your prepared ${
                    prepared.enquiryType === "general"
                      ? "general enquiry"
                      : "accommodation enquiry"
                  } in WhatsApp, or call us directly.`}
            </p>
            <div className="flex flex-col sm:flex-row sm:items-center gap-3 pt-1">
              <a
                href={prepared.url}
                target="_blank"
                rel="noopener noreferrer"
                data-ga-skip="true"
                className="inline-flex items-center justify-center gap-1.5 min-h-[44px] rounded-[4px] bg-[#263E32] hover:bg-[#1C2F26] px-5 py-2.5 font-button text-xs font-semibold uppercase tracking-[0.12em] text-[#F8F5EE] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#263E32] focus-visible:ring-offset-2 focus-visible:ring-offset-[#F8F5EE]"
              >
                <span>
                  {isFr ? "Ouvrir la demande dans WhatsApp" : "Open Enquiry in WhatsApp"}
                </span>
                <ExternalLink className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              </a>
              <a
                href={`tel:${selectedProperty.phone.replace(/[^\d+]/g, "")}`}
                className="inline-flex items-center justify-center gap-1.5 min-h-[44px] rounded-[4px] border border-[#263E32]/45 hover:border-[#263E32] px-5 py-2.5 font-button text-xs font-semibold uppercase tracking-[0.12em] text-[#263E32] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#263E32] focus-visible:ring-offset-2 focus-visible:ring-offset-[#F8F5EE]"
              >
                <Phone className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                <span>{selectedProperty.phone}</span>
              </a>
            </div>
          </div>
        )}
      </form>
    </div>
  );
}
