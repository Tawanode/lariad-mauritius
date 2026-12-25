"use client";

import { useState } from "react";
import Link from "next/link";
import {
  ChevronDown,
  ChevronRight,
  ExternalLink,
  Image as ImageIcon,
  Lock,
  Plus,
  RotateCcw,
  ShieldAlert,
  Unlock,
} from "lucide-react";
import type { CmsSectionPayload } from "@/types/cms";
import type { AdminCmsMediaOption } from "@/lib/admin/cms-types";
import type { CmsRenderData } from "@/lib/cms/render-types";
import type { PublicLocale } from "@/lib/i18n/config";
import { SECTION_REGISTRY_META } from "@/lib/cms/registry";
import { translateText } from "@/lib/i18n/translations";
import {
  DB_COLLECTION_META,
  buildDefaultContactInfoItems,
  buildDefaultPolicyItems,
  getAvailableCollectionOptions,
  parseCollectionConfig,
  resolveCollectionRecords,
  resolvePolicySource,
  resolveSectionRepeatableItems,
} from "@/lib/cms/section-items";
import { RepeatableItemsEditor } from "./RepeatableItemsEditor";
import { CollectionItemsEditor } from "./CollectionItemsEditor";
import {
  FormField,
  adminInputClass,
  adminSecondaryBtnClass,
  adminSelectClass,
  adminTextareaClass,
} from "@/components/admin/ui/FormPrimitives";

function Group({
  title,
  defaultOpen = true,
  children,
}: {
  title: string;
  defaultOpen?: boolean;
  children: React.ReactNode;
}) {
  const [open, setOpen] = useState(defaultOpen);
  return (
    <div className="rounded-[6px] border border-[#E6D4B7]/80 bg-white overflow-hidden">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        className="w-full flex items-center justify-between px-3.5 py-2.5 bg-[#F8F5EE]/70 text-left text-xs font-semibold text-[#232923] cursor-pointer"
      >
        <span>{title}</span>
        {open ? (
          <ChevronDown className="h-3.5 w-3.5 text-[#62685F]" aria-hidden="true" />
        ) : (
          <ChevronRight className="h-3.5 w-3.5 text-[#62685F]" aria-hidden="true" />
        )}
      </button>
      {open && <div className="p-3.5 space-y-3">{children}</div>}
    </div>
  );
}

export function SectionSettingsForm({
  section,
  mediaOptions,
  previewData,
  contentLocale = "en",
  onChangeContentLocale,
  onChange,
}: {
  section: CmsSectionPayload;
  mediaOptions: AdminCmsMediaOption[];
  previewData?: CmsRenderData;
  contentLocale?: PublicLocale;
  onChangeContentLocale?: (next: PublicLocale) => void;
  onChange: (next: CmsSectionPayload) => void;
}) {
  const [editView, setEditView] = useState<"active" | "both">("active");
  const meta = SECTION_REGISTRY_META[section.sectionType];
  const c = section.content ?? {};
  const primaryProp =
    previewData?.activeProperty ?? previewData?.primaryProperty ?? null;
  const collectionMeta = DB_COLLECTION_META[section.sectionType] ?? null;
  const isLocked = c.translationLocked === true;
  const policySource =
    section.sectionType === "policies_grid" ? resolvePolicySource(c) : null;

  const showEn = editView === "both" || contentLocale === "en";
  const showFr = editView === "both" || contentLocale === "fr";

  const updateContent = (patch: Record<string, unknown>) => {
    onChange({
      ...section,
      content: { ...c, ...patch },
    });
  };

  const bodyArray = Array.isArray(c.body) ? (c.body as string[]) : [];
  const bodyFrArray = Array.isArray(c.bodyFr) ? (c.bodyFr as string[]) : [];
  const repeatableResolved =
    meta?.supportsItems && !collectionMeta
      ? resolveSectionRepeatableItems(section.sectionType, c, primaryProp, {
          includeHidden: true,
          fallbackTranslate: translateText,
        })
      : null;

  const availableCollectionOptions =
    collectionMeta && previewData
      ? getAvailableCollectionOptions(section.sectionType, c, previewData)
      : [];
  const collectionConfig = collectionMeta ? parseCollectionConfig(c) : null;
  const activeCollectionCount = collectionMeta
    ? resolveCollectionRecords(availableCollectionOptions, c, {
        includeHidden: true,
      }).items.length
    : 0;

  const primaryCta = (c.primaryCta as Record<string, unknown> | undefined) ?? null;
  const secondaryCta = (c.secondaryCta as Record<string, unknown> | undefined) ?? null;

  const selectedMedia =
    typeof c.mediaAssetId === "string"
      ? mediaOptions.find((m) => m.id === c.mediaAssetId) ?? null
      : null;

  return (
    <div className="space-y-3">
      <div className="rounded-[6px] border border-[#E6D4B7] bg-[#F8F5EE]/50 px-3.5 py-2.5 space-y-2">
        <div className="flex items-center justify-between gap-2">
          <p className="text-[11px] uppercase tracking-wider text-[#62685F] font-medium">
            {meta?.label ?? section.sectionType}
          </p>
          <div className="flex items-center gap-2">
            {section.sectionType === "property_showcase" && (
              <Link
                href="/admin/properties"
                className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#263E32] hover:underline"
              >
                <span>Manage Properties</span>
                <ExternalLink className="h-3 w-3" aria-hidden="true" />
              </Link>
            )}
            <button
              type="button"
              onClick={() => updateContent({ translationLocked: !isLocked })}
              title={
                isLocked
                  ? "Unlock section so automatic translation can update it"
                  : "Lock section to protect manual EN/FR edits from automatic translation"
              }
              className={`inline-flex items-center gap-1 rounded-[4px] border px-2 py-0.5 text-[10px] font-semibold cursor-pointer ${
                isLocked
                  ? "border-[#263E32] bg-[#263E32] text-[#F8F5EE]"
                  : "border-[#E6D4B7] bg-white text-[#62685F] hover:text-[#232923]"
              }`}
            >
              {isLocked ? (
                <Lock className="h-3 w-3" aria-hidden="true" />
              ) : (
                <Unlock className="h-3 w-3" aria-hidden="true" />
              )}
              <span>{isLocked ? "Locked" : "Lock"}</span>
            </button>
          </div>
        </div>
        <p className="text-xs text-[#232923]">{meta?.description}</p>

        {/* Explicit Content Editing Language Selector (independent of Preview Language) */}
        <div className="flex items-center justify-between gap-2 pt-1 border-t border-[#E6D4B7]/60">
          <span className="text-[10px] font-semibold uppercase tracking-wider text-[#62685F]">
            Edit Language
          </span>
          <div
            role="group"
            aria-label="Content editing language"
            className="inline-flex rounded-[4px] border border-[#E6D4B7] bg-white p-0.5 text-[10px]"
          >
            {(["en", "fr"] as const).map((loc) => (
              <button
                key={loc}
                type="button"
                translate="no"
                onClick={() => {
                  setEditView("active");
                  onChangeContentLocale?.(loc);
                }}
                className={`notranslate rounded-[3px] px-2 py-0.5 font-semibold uppercase cursor-pointer ${
                  editView === "active" && contentLocale === loc
                    ? "bg-[#263E32] text-[#F8F5EE]"
                    : "text-[#62685F] hover:text-[#232923]"
                }`}
              >
                {loc}
              </button>
            ))}
            <button
              type="button"
              onClick={() => setEditView("both")}
              className={`rounded-[3px] px-2 py-0.5 font-semibold cursor-pointer ${
                editView === "both"
                  ? "bg-[#263E32] text-[#F8F5EE]"
                  : "text-[#62685F] hover:text-[#232923]"
              }`}
            >
              EN + FR
            </button>
          </div>
        </div>
      </div>

      <Group title="Content & Headings" defaultOpen>
        {showEn && (
          <FormField label="Eyebrow / Kicker (EN)" htmlFor={`sec-eyebrow-${section.id}`}>
            <input
              id={`sec-eyebrow-${section.id}`}
              name="eyebrow"
              value={String(c.eyebrow ?? "")}
              onChange={(e) => updateContent({ eyebrow: e.target.value })}
              className={adminInputClass}
            />
          </FormField>
        )}
        {showFr && (
          <FormField label="Eyebrow / Kicker (FR)" htmlFor={`sec-eyebrow-fr-${section.id}`}>
            <input
              id={`sec-eyebrow-fr-${section.id}`}
              name="eyebrowFr"
              placeholder={translateText(String(c.eyebrow ?? ""), "fr") || "Version française…"}
              value={String(c.eyebrowFr ?? "")}
              onChange={(e) => updateContent({ eyebrowFr: e.target.value })}
              className={adminInputClass}
            />
          </FormField>
        )}

        {showEn && (
          <FormField label="Heading (EN)" htmlFor={`sec-heading-${section.id}`}>
            <input
              id={`sec-heading-${section.id}`}
              name="heading"
              value={String(c.heading ?? "")}
              onChange={(e) => updateContent({ heading: e.target.value })}
              className={adminInputClass}
            />
          </FormField>
        )}
        {showFr && (
          <FormField label="Heading (FR)" htmlFor={`sec-heading-fr-${section.id}`}>
            <input
              id={`sec-heading-fr-${section.id}`}
              name="headingFr"
              placeholder={translateText(String(c.heading ?? ""), "fr") || "Titre en français…"}
              value={String(c.headingFr ?? "")}
              onChange={(e) => updateContent({ headingFr: e.target.value })}
              className={adminInputClass}
            />
          </FormField>
        )}

        {showEn && (
          <FormField label="Subheading / Intro (EN)" htmlFor={`sec-subheading-${section.id}`}>
            <textarea
              id={`sec-subheading-${section.id}`}
              name="subheading"
              rows={3}
              value={String(c.subheading ?? "")}
              onChange={(e) => updateContent({ subheading: e.target.value })}
              className={adminTextareaClass}
            />
          </FormField>
        )}
        {showFr && (
          <FormField label="Subheading / Intro (FR)" htmlFor={`sec-subheading-fr-${section.id}`}>
            <textarea
              id={`sec-subheading-fr-${section.id}`}
              name="subheadingFr"
              rows={3}
              placeholder={translateText(String(c.subheading ?? ""), "fr") || "Sous-titre en français…"}
              value={String(c.subheadingFr ?? "")}
              onChange={(e) => updateContent({ subheadingFr: e.target.value })}
              className={adminTextareaClass}
            />
          </FormField>
        )}

        {section.sectionType === "editorial_split" && (
          <div className="space-y-2">
            <p className="text-xs font-semibold text-[#232923]">Body Paragraphs</p>
            {Array.from({
              length: Math.max(bodyArray.length, bodyFrArray.length),
            }).map((_, idx) => (
              <div key={idx} className="space-y-1.5 rounded-[4px] border border-[#E6D4B7]/70 bg-[#F8F5EE]/40 p-2">
                {showEn && (
                  <textarea
                    rows={3}
                    aria-label={`Paragraph ${idx + 1} (EN)`}
                    placeholder={`Paragraph ${idx + 1} (English)`}
                    value={bodyArray[idx] ?? ""}
                    onChange={(e) => {
                      const next = [...bodyArray];
                      next[idx] = e.target.value;
                      updateContent({ body: next });
                    }}
                    className={adminTextareaClass}
                  />
                )}
                {showFr && (
                  <textarea
                    rows={3}
                    aria-label={`Paragraph ${idx + 1} (FR)`}
                    placeholder={
                      translateText(bodyArray[idx] ?? "", "fr") ||
                      `Paragraphe ${idx + 1} (Français)`
                    }
                    value={bodyFrArray[idx] ?? ""}
                    onChange={(e) => {
                      const next = [...bodyFrArray];
                      next[idx] = e.target.value;
                      updateContent({ bodyFr: next });
                    }}
                    className={adminTextareaClass}
                  />
                )}
                <button
                  type="button"
                  onClick={() =>
                    updateContent({
                      body: bodyArray.filter((_, i) => i !== idx),
                      bodyFr: bodyFrArray.filter((_, i) => i !== idx),
                    })
                  }
                  className="text-[11px] text-[#9E3A2A] hover:underline cursor-pointer"
                >
                  Remove paragraph
                </button>
              </div>
            ))}
            <button
              type="button"
              onClick={() =>
                updateContent({
                  body: [...bodyArray, ""],
                  bodyFr: [...bodyFrArray, ""],
                })
              }
              className={adminSecondaryBtnClass}
            >
              <Plus className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Add Paragraph</span>
            </button>
          </div>
        )}
      </Group>

      {meta?.supportsMedia && (
        <Group title="Image & Media" defaultOpen={false}>
          {selectedMedia ? (
            <div className="space-y-2">
              <div className="relative aspect-[16/10] w-full overflow-hidden rounded-[4px] border border-[#E6D4B7] bg-[#F8F5EE]">
                <img
                  src={selectedMedia.url}
                  alt={selectedMedia.alt}
                  loading="lazy"
                  decoding="async"
                  className="h-full w-full object-cover"
                />
              </div>
              <button
                type="button"
                onClick={() => updateContent({ mediaAssetId: undefined })}
                className="text-[11px] text-[#9E3A2A] hover:underline cursor-pointer"
              >
                Remove image association
              </button>
            </div>
          ) : (
            <div className="flex items-center gap-2 rounded-[4px] border border-dashed border-[#D8CBB3] bg-[#F8F5EE]/60 p-3 text-xs text-[#62685F]">
              <ImageIcon className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>No image selected</span>
            </div>
          )}

          <FormField label="Select from Media Library" htmlFor={`sec-media-${section.id}`}>
            <select
              id={`sec-media-${section.id}`}
              value={typeof c.mediaAssetId === "string" ? c.mediaAssetId : ""}
              onChange={(e) => {
                const chosen = mediaOptions.find((m) => m.id === e.target.value);
                updateContent({
                  mediaAssetId: e.target.value || undefined,
                  ...(chosen && !c.imageAlt ? { imageAlt: chosen.alt } : {}),
                });
              }}
              className={adminSelectClass}
            >
              <option value="">None</option>
              {mediaOptions.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.visibility === "private_draft" ? "[Draft] " : ""}
                  {(m.caption || m.alt || m.url).slice(0, 48)}
                </option>
              ))}
            </select>
          </FormField>
          <FormField label="Alternative Text (SEO & Accessibility)" htmlFor={`sec-alt-${section.id}`}>
            <input
              id={`sec-alt-${section.id}`}
              value={String(c.imageAlt ?? "")}
              onChange={(e) => updateContent({ imageAlt: e.target.value })}
              className={adminInputClass}
            />
          </FormField>
        </Group>
      )}

      {meta?.supportsCtas && (
        <Group title="Buttons & CTAs" defaultOpen={false}>
          <div className="space-y-2 border-b border-[#F8F5EE] pb-3">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-[#62685F]">
              Primary Button
            </p>
            <input
              placeholder="Button label (EN)"
              aria-label="Primary button label (EN)"
              value={String(primaryCta?.label ?? "")}
              onChange={(e) =>
                updateContent({
                  primaryCta: e.target.value
                    ? {
                        label: e.target.value,
                        labelFr: typeof primaryCta?.labelFr === "string" ? primaryCta.labelFr : undefined,
                        href: String(primaryCta?.href ?? "/contact#enquiry-form"),
                        variant: String(primaryCta?.variant ?? "primary"),
                      }
                    : null,
                })
              }
              className={adminInputClass}
            />
            {primaryCta && (
              <input
                placeholder={
                  translateText(String(primaryCta.label ?? ""), "fr") ||
                  "Button label (FR)"
                }
                aria-label="Primary button label (FR)"
                value={String(primaryCta.labelFr ?? "")}
                onChange={(e) =>
                  updateContent({
                    primaryCta: { ...primaryCta, labelFr: e.target.value },
                  })
                }
                className={adminInputClass}
              />
            )}
            <input
              placeholder="/rooms or https://..."
              aria-label="Primary button URL"
              value={String(primaryCta?.href ?? "")}
              onChange={(e) =>
                updateContent({
                  primaryCta: {
                    label: String(primaryCta?.label ?? "Learn More"),
                    href: e.target.value,
                    variant: String(primaryCta?.variant ?? "primary"),
                  },
                })
              }
              className={adminInputClass}
            />
            <select
              aria-label="Primary button style"
              value={String(primaryCta?.variant ?? "primary")}
              onChange={(e) =>
                primaryCta &&
                updateContent({
                  primaryCta: { ...primaryCta, variant: e.target.value },
                })
              }
              className={adminSelectClass}
            >
              <option value="primary">Forest Green</option>
              <option value="vanilla">Vanilla Beige</option>
              <option value="outline-light">Outline (Light Text)</option>
              <option value="outline-dark">Outline (Dark Text)</option>
            </select>
          </div>

          <div className="space-y-2">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-[#62685F]">
              Secondary Button
            </p>
            <input
              placeholder="Button label (EN, optional)"
              aria-label="Secondary button label (EN)"
              value={String(secondaryCta?.label ?? "")}
              onChange={(e) =>
                updateContent({
                  secondaryCta: e.target.value
                    ? {
                        label: e.target.value,
                        labelFr: typeof secondaryCta?.labelFr === "string" ? secondaryCta.labelFr : undefined,
                        href: String(secondaryCta?.href ?? "/rooms"),
                        variant: String(secondaryCta?.variant ?? "outline-dark"),
                      }
                    : null,
                })
              }
              className={adminInputClass}
            />
            {secondaryCta && (
              <>
                <input
                  placeholder={
                    translateText(String(secondaryCta.label ?? ""), "fr") ||
                    "Button label (FR)"
                  }
                  aria-label="Secondary button label (FR)"
                  value={String(secondaryCta.labelFr ?? "")}
                  onChange={(e) =>
                    updateContent({
                      secondaryCta: { ...secondaryCta, labelFr: e.target.value },
                    })
                  }
                  className={adminInputClass}
                />
                <input
                  placeholder="/rooms or https://..."
                  aria-label="Secondary button URL"
                  value={String(secondaryCta.href ?? "")}
                  onChange={(e) =>
                    updateContent({
                      secondaryCta: { ...secondaryCta, href: e.target.value },
                    })
                  }
                  className={adminInputClass}
                />
              </>
            )}
          </div>
        </Group>
      )}

      {repeatableResolved && (
        <Group
          title={`Repeatable Items (${repeatableResolved.items.length})`}
          defaultOpen={
            section.sectionType === "policies_grid" ||
            section.sectionType === "contact_info" ||
            repeatableResolved.items.length > 0
          }
        >
          {section.sectionType === "policies_grid" && (
            <div
              className={`rounded-[5px] border px-2.5 py-2 text-[11px] space-y-1.5 ${
                policySource === "override"
                  ? "border-[#B87D3B]/45 bg-[#B87D3B]/10 text-[#6B4214]"
                  : "border-[#263E32]/25 bg-[#F8F5EE] text-[#232923]"
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1 font-semibold">
                  {policySource === "override" && (
                    <ShieldAlert className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  )}
                  {policySource === "override"
                    ? "Page-Level Policy Override Active"
                    : "Synced with Authoritative Property Policies"}
                </span>
                {policySource === "override" && (
                  <button
                    type="button"
                    onClick={() =>
                      updateContent({
                        policySource: "property",
                        items: undefined,
                      })
                    }
                    className="inline-flex items-center gap-1 font-semibold text-[#263E32] hover:underline cursor-pointer shrink-0"
                  >
                    <RotateCcw className="h-3 w-3" aria-hidden="true" />
                    <span>Revert</span>
                  </button>
                )}
              </div>
              <p className="text-[10px] leading-snug opacity-90">
                {policySource === "override"
                  ? "Edits below apply only to this page and do not overwrite authoritative property policies in Properties."
                  : "Displaying live property policies. Editing any card below creates an explicit page-level override without altering other pages."}
              </p>
            </div>
          )}

          <RepeatableItemsEditor
            sectionType={section.sectionType}
            variant={section.variant}
            items={repeatableResolved.items}
            isFallbackInitialized={repeatableResolved.isFallbackInitialized}
            defaultItems={
              section.sectionType === "policies_grid"
                ? buildDefaultPolicyItems(primaryProp, translateText)
                : section.sectionType === "contact_info"
                  ? buildDefaultContactInfoItems(primaryProp)
                  : undefined
            }
            mediaOptions={mediaOptions}
            manageModuleHref={
              section.sectionType === "policies_grid"
                ? "/admin/properties"
                : undefined
            }
            manageModuleLabel={
              section.sectionType === "policies_grid"
                ? "Authoritative Property Policies"
                : undefined
            }
            onChange={(nextItems) =>
              updateContent(
                section.sectionType === "policies_grid"
                  ? { policySource: "override", items: nextItems }
                  : { items: nextItems }
              )
            }
          />
        </Group>
      )}

      {collectionMeta && previewData && (
        <Group
          title={`${collectionMeta.label} (${activeCollectionCount})`}
          defaultOpen
        >
          <CollectionItemsEditor
            meta={collectionMeta}
            availableRecords={availableCollectionOptions}
            config={collectionConfig}
            onChange={(nextConfig) =>
              updateContent({ collectionConfig: nextConfig })
            }
          />
        </Group>
      )}

      <Group title="Layout & Approved Design Tokens" defaultOpen={false}>
        {meta && meta.variants.length > 1 && (
          <FormField label="Layout Variant" htmlFor={`sec-variant-${section.id}`}>
            <select
              id={`sec-variant-${section.id}`}
              value={section.variant ?? meta.variants[0]}
              onChange={(e) => onChange({ ...section, variant: e.target.value })}
              className={adminSelectClass}
            >
              {meta.variants.map((v) => (
                <option key={v} value={v}>
                  {v.replace(/_/g, " ")}
                </option>
              ))}
            </select>
          </FormField>
        )}

        <div className="grid grid-cols-2 gap-2.5">
          <FormField label="Background" htmlFor={`sec-tone-${section.id}`}>
            <select
              id={`sec-tone-${section.id}`}
              value={String(c.tone ?? "ivory")}
              onChange={(e) => updateContent({ tone: e.target.value })}
              className={adminSelectClass}
            >
              {(meta?.allowedTones ?? ["ivory", "white", "vanilla", "forest"]).map((t) => (
                <option key={t} value={t}>
                  {t === "ivory"
                    ? "Warm Ivory"
                    : t === "forest"
                      ? "Forest Green"
                      : t === "vanilla"
                        ? "Vanilla Beige"
                        : "White"}
                </option>
              ))}
            </select>
          </FormField>
          <FormField label="Spacing" htmlFor={`sec-spacing-${section.id}`}>
            <select
              id={`sec-spacing-${section.id}`}
              value={String(c.spacing ?? "default")}
              onChange={(e) => updateContent({ spacing: e.target.value })}
              className={adminSelectClass}
            >
              <option value="compact">Compact</option>
              <option value="default">Default</option>
              <option value="generous">Generous</option>
            </select>
          </FormField>
        </div>

        {section.sectionType === "editorial_split" && (
          <div className="grid grid-cols-2 gap-2.5">
            <FormField label="Image Position" htmlFor={`sec-imgpos-${section.id}`}>
              <select
                id={`sec-imgpos-${section.id}`}
                value={String(c.imagePosition ?? "right")}
                onChange={(e) => updateContent({ imagePosition: e.target.value })}
                className={adminSelectClass}
              >
                <option value="left">Left</option>
                <option value="right">Right</option>
              </select>
            </FormField>
            <FormField label="Aspect Ratio" htmlFor={`sec-ratio-${section.id}`}>
              <select
                id={`sec-ratio-${section.id}`}
                value={String(c.aspectRatio ?? "4:5")}
                onChange={(e) => updateContent({ aspectRatio: e.target.value })}
                className={adminSelectClass}
              >
                <option value="4:3">4:3</option>
                <option value="4:5">4:5</option>
                <option value="16:10">16:10</option>
                <option value="square">Square</option>
              </select>
            </FormField>
          </div>
        )}

        {section.sectionType === "faq_accordion" && (
          <FormField label="FAQ Collection Scope" htmlFor={`sec-faqscope-${section.id}`}>
            <select
              id={`sec-faqscope-${section.id}`}
              value={String(c.faqScope ?? "home")}
              onChange={(e) => updateContent({ faqScope: e.target.value })}
              className={adminSelectClass}
            >
              <option value="home">Homepage</option>
              <option value="rooms">Rooms</option>
              <option value="experiences">Experiences</option>
              <option value="contact">Contact</option>
              <option value="all">All Published FAQs</option>
            </select>
          </FormField>
        )}

        {(section.sectionType === "gallery_preview" ||
          section.sectionType === "experiences_grid" ||
          section.sectionType === "reviews_grid" ||
          section.sectionType === "room_showcase") && (
          <FormField label="Max Items Displayed" htmlFor={`sec-max-${section.id}`}>
            <input
              id={`sec-max-${section.id}`}
              type="number"
              min={1}
              max={24}
              value={Number(c.maxItems ?? 6)}
              onChange={(e) =>
                updateContent({ maxItems: Math.max(1, Math.min(24, Number(e.target.value) || 1)) })
              }
              className={adminInputClass}
            />
          </FormField>
        )}
      </Group>
    </div>
  );
}
