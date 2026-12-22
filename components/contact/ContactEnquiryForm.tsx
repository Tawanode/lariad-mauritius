"use client";

import { useMemo, useRef, useState } from "react";
import { useSearchParams } from "next/navigation";
import {
  AlertCircle,
  ExternalLink,
  MessageCircle,
  Phone,
} from "lucide-react";
import { propertyDetails, rooms } from "@/data/content";
import { trackGaEvent } from "@/components/analytics/GoogleAnalytics";
import { extractLocaleFromPath, sanitizePagePath } from "@/lib/analytics/ga4";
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

export default function ContactEnquiryForm({
  initialTodayIso,
  properties: propOptionsInput,
}: ContactEnquiryFormProps) {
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
  const formRef = useRef<HTMLFormElement>(null);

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
    trackGaEvent("whatsapp_click", {
      language: extractLocaleFromPath(currentPath),
      page_path: currentPath,
      property_slug: selectedProperty.slug,
      cta_placement: "contact_form_whatsapp",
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
        noValidate
        className="space-y-7"
      >
        {/* Enquiry Type Segmented Radio Group */}
        <fieldset className="space-y-2.5">
          <legend className="font-button text-sm font-medium text-[#232923]">
            Enquiry Type
          </legend>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {(
              [
                {
                  value: "accommodation" as const,
                  title: "Accommodation Enquiry",
                  description: "Dates, apartments & guest count",
                },
                {
                  value: "general" as const,
                  title: "General Enquiry",
                  description: "Questions, parking or arrival info",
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
              Please review {errorCount === 1 ? "the highlighted field" : `the ${errorCount} highlighted fields`}{" "}
              before continuing to WhatsApp.
            </p>
          </div>
        )}

        {/* Group 1: Contact Information */}
        <div className="space-y-4">
          <h3 className="font-display text-[22px] sm:text-[24px] text-[#232923] font-normal border-b border-[#E6D4B7]/65 pb-2">
            Your Contact Details
          </h3>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-5">
            <div className="space-y-1.5 md:col-span-2">
              <label
                htmlFor="contact-full-name"
                className="block font-button text-[13px] sm:text-sm font-medium text-[#232923]"
              >
                Full Name{" "}
                <span className="text-[#62685F] font-normal">(required)</span>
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
                  <span>{errors.fullName}</span>
                </p>
              )}
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="contact-email"
                className="block font-button text-[13px] sm:text-sm font-medium text-[#232923]"
              >
                Email Address{" "}
                <span className="text-[#62685F] font-normal">(optional)</span>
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
                  <span>{errors.email}</span>
                </p>
              )}
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="contact-phone"
                className="block font-button text-[13px] sm:text-sm font-medium text-[#232923]"
              >
                Phone Number{" "}
                <span className="text-[#62685F] font-normal">(optional)</span>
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
                  <span>{errors.phone}</span>
                </p>
              )}
            </div>
          </div>
        </div>

        {/* Group 2: Accommodation Details (shown only for accommodation enquiries) */}
        {enquiryType === "accommodation" && (
          <div className="space-y-4">
            <h3 className="font-display text-[22px] sm:text-[24px] text-[#232923] font-normal border-b border-[#E6D4B7]/65 pb-2">
              Stay Details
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
                  Preferred Accommodation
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
                      {option.label}
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-1.5">
                <label
                  htmlFor="contact-check-in"
                  className="block font-button text-[13px] sm:text-sm font-medium text-[#232923]"
                >
                  Check-in Date{" "}
                  <span className="text-[#62685F] font-normal">(optional)</span>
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
                    <span>{errors.checkIn}</span>
                  </p>
                )}
              </div>

              <div className="space-y-1.5">
                <label
                  htmlFor="contact-check-out"
                  className="block font-button text-[13px] sm:text-sm font-medium text-[#232923]"
                >
                  Check-out Date{" "}
                  <span className="text-[#62685F] font-normal">(optional)</span>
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
                    <span>{errors.checkOut}</span>
                  </p>
                )}
              </div>

              <p
                id="contact-dates-hint"
                className="md:col-span-2 font-button text-xs text-[#62685F] -mt-1"
              >
                Leave both date fields blank if your travel dates are flexible.
                Availability is confirmed directly on WhatsApp.
              </p>

              <div className="space-y-1.5">
                <label
                  htmlFor="contact-adults"
                  className="block font-button text-[13px] sm:text-sm font-medium text-[#232923]"
                >
                  Adults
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
                      {count} {count === 1 ? "Adult" : "Adults"}
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-1.5">
                <label
                  htmlFor="contact-children"
                  className="block font-button text-[13px] sm:text-sm font-medium text-[#232923]"
                >
                  Children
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
                      {count} {count === 1 ? "Child" : "Children"}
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
                    {errors.guests ??
                      `The ${selectedRoom.name} accommodates up to ${selectedRoom.maxGuests} guests (you selected ${totalGuests}). Please adjust your guest count or contact us directly for assistance.`}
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
              ? "Your Message"
              : "Message or Special Requests"}{" "}
            <span className="text-[#62685F] font-normal">
              ({enquiryType === "general" ? "required" : "optional"})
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
              <span>{errors.message}</span>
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
            <span>{isCooldown ? "Opening WhatsApp…" : "Continue to WhatsApp"}</span>
          </button>

          <p className="font-button text-xs sm:text-[13px] text-[#62685F] leading-[1.6]">
            Your enquiry will open in WhatsApp for you to review and send.
            Submitting an enquiry does not confirm a reservation.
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
                ? "Your browser blocked the WhatsApp window."
                : "Your enquiry is ready to review in WhatsApp."}
            </p>
            <p className="font-button text-xs sm:text-[13px] text-[#62685F] leading-[1.6]">
              No message has been sent automatically and this does not create a
              confirmed reservation. Use the button below to open your prepared{" "}
              {prepared.enquiryType === "general"
                ? "general enquiry"
                : "accommodation enquiry"}{" "}
              in WhatsApp, or call us directly.
            </p>
            <div className="flex flex-col sm:flex-row sm:items-center gap-3 pt-1">
              <a
                href={prepared.url}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center justify-center gap-1.5 min-h-[44px] rounded-[4px] bg-[#263E32] hover:bg-[#1C2F26] px-5 py-2.5 font-button text-xs font-semibold uppercase tracking-[0.12em] text-[#F8F5EE] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#263E32] focus-visible:ring-offset-2 focus-visible:ring-offset-[#F8F5EE]"
              >
                <span>Open Enquiry in WhatsApp</span>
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
