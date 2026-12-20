"use client";

import { useState } from "react";
import {
  ArrowDown,
  ArrowUp,
  ChevronDown,
  ChevronRight,
  Copy,
  Image as ImageIcon,
  Plus,
  Trash2,
} from "lucide-react";
import type { CmsSectionPayload } from "@/types/cms";
import type { AdminCmsMediaOption } from "@/lib/admin/cms-types";
import {
  APPROVED_ICON_OPTIONS,
  SECTION_REGISTRY_META,
} from "@/lib/cms/registry";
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

function makeItemId() {
  return `item-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
}

export function SectionSettingsForm({
  section,
  mediaOptions,
  onChange,
}: {
  section: CmsSectionPayload;
  mediaOptions: AdminCmsMediaOption[];
  onChange: (next: CmsSectionPayload) => void;
}) {
  const meta = SECTION_REGISTRY_META[section.sectionType];
  const c = section.content ?? {};

  const updateContent = (patch: Record<string, unknown>) => {
    onChange({
      ...section,
      content: { ...c, ...patch },
    });
  };

  const bodyArray = Array.isArray(c.body) ? (c.body as string[]) : [];
  const items = Array.isArray(c.items)
    ? (c.items as Array<Record<string, unknown>>)
    : [];

  const primaryCta = (c.primaryCta as Record<string, unknown> | undefined) ?? null;
  const secondaryCta = (c.secondaryCta as Record<string, unknown> | undefined) ?? null;

  const selectedMedia =
    typeof c.mediaAssetId === "string"
      ? mediaOptions.find((m) => m.id === c.mediaAssetId) ?? null
      : null;

  const updateItem = (idx: number, patch: Record<string, unknown>) => {
    const next = items.map((it, i) => (i === idx ? { ...it, ...patch } : it));
    updateContent({ items: next });
  };

  const moveItem = (idx: number, dir: -1 | 1) => {
    const target = idx + dir;
    if (target < 0 || target >= items.length) return;
    const next = [...items];
    [next[idx], next[target]] = [next[target], next[idx]];
    updateContent({ items: next });
  };

  return (
    <div className="space-y-3">
      <div className="rounded-[6px] border border-[#E6D4B7] bg-[#F8F5EE]/50 px-3.5 py-2.5">
        <p className="text-[11px] uppercase tracking-wider text-[#62685F] font-medium">
          {meta?.label ?? section.sectionType}
        </p>
        <p className="text-xs text-[#232923] mt-0.5">{meta?.description}</p>
      </div>

      <Group title="Content & Headings" defaultOpen>
        <FormField label="Eyebrow / Kicker" htmlFor={`sec-eyebrow-${section.id}`}>
          <input
            id={`sec-eyebrow-${section.id}`}
            name="eyebrow"
            value={String(c.eyebrow ?? "")}
            onChange={(e) => updateContent({ eyebrow: e.target.value })}
            className={adminInputClass}
          />
        </FormField>
        <FormField label="Heading" htmlFor={`sec-heading-${section.id}`}>
          <input
            id={`sec-heading-${section.id}`}
            name="heading"
            value={String(c.heading ?? "")}
            onChange={(e) => updateContent({ heading: e.target.value })}
            className={adminInputClass}
          />
        </FormField>
        <FormField label="Subheading / Intro" htmlFor={`sec-subheading-${section.id}`}>
          <textarea
            id={`sec-subheading-${section.id}`}
            name="subheading"
            rows={3}
            value={String(c.subheading ?? "")}
            onChange={(e) => updateContent({ subheading: e.target.value })}
            className={adminTextareaClass}
          />
        </FormField>

        {section.sectionType === "editorial_split" && (
          <div className="space-y-2">
            <p className="text-xs font-semibold text-[#232923]">Body Paragraphs</p>
            {bodyArray.map((para, idx) => (
              <div key={idx} className="space-y-1">
                <textarea
                  rows={3}
                  aria-label={`Paragraph ${idx + 1}`}
                  value={para}
                  onChange={(e) => {
                    const next = [...bodyArray];
                    next[idx] = e.target.value;
                    updateContent({ body: next });
                  }}
                  className={adminTextareaClass}
                />
                <button
                  type="button"
                  onClick={() => updateContent({ body: bodyArray.filter((_, i) => i !== idx) })}
                  className="text-[11px] text-[#9E3A2A] hover:underline cursor-pointer"
                >
                  Remove paragraph
                </button>
              </div>
            ))}
            <button
              type="button"
              onClick={() => updateContent({ body: [...bodyArray, ""] })}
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
              placeholder="Button label"
              aria-label="Primary button label"
              value={String(primaryCta?.label ?? "")}
              onChange={(e) =>
                updateContent({
                  primaryCta: e.target.value
                    ? {
                        label: e.target.value,
                        href: String(primaryCta?.href ?? "/contact#enquiry-form"),
                        variant: String(primaryCta?.variant ?? "primary"),
                      }
                    : null,
                })
              }
              className={adminInputClass}
            />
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
              placeholder="Button label (optional)"
              aria-label="Secondary button label"
              value={String(secondaryCta?.label ?? "")}
              onChange={(e) =>
                updateContent({
                  secondaryCta: e.target.value
                    ? {
                        label: e.target.value,
                        href: String(secondaryCta?.href ?? "/rooms"),
                        variant: String(secondaryCta?.variant ?? "outline-dark"),
                      }
                    : null,
                })
              }
              className={adminInputClass}
            />
            {secondaryCta && (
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
            )}
          </div>
        </Group>
      )}

      {meta?.supportsItems && (
        <Group title={`Repeatable Items (${items.length})`} defaultOpen={false}>
          <div className="space-y-3">
            {items.map((item, idx) => (
              <div
                key={String(item.id ?? idx)}
                className="rounded-[4px] border border-[#E6D4B7] bg-[#F8F5EE]/40 p-3 space-y-2"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11px] font-semibold text-[#62685F]">
                    Item {idx + 1}
                  </span>
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => moveItem(idx, -1)}
                      disabled={idx === 0}
                      aria-label={`Move item ${idx + 1} up`}
                      className="p-1 text-[#62685F] hover:text-[#232923] disabled:opacity-30 cursor-pointer"
                    >
                      <ArrowUp className="h-3 w-3" aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      onClick={() => moveItem(idx, 1)}
                      disabled={idx === items.length - 1}
                      aria-label={`Move item ${idx + 1} down`}
                      className="p-1 text-[#62685F] hover:text-[#232923] disabled:opacity-30 cursor-pointer"
                    >
                      <ArrowDown className="h-3 w-3" aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        const copy = { ...item, id: makeItemId() };
                        updateContent({
                          items: [...items.slice(0, idx + 1), copy, ...items.slice(idx + 1)],
                        });
                      }}
                      aria-label={`Duplicate item ${idx + 1}`}
                      className="p-1 text-[#62685F] hover:text-[#232923] cursor-pointer"
                    >
                      <Copy className="h-3 w-3" aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        updateContent({ items: items.filter((_, i) => i !== idx) })
                      }
                      aria-label={`Remove item ${idx + 1}`}
                      className="p-1 text-[#9E3A2A] hover:bg-[#9E3A2A]/10 rounded cursor-pointer"
                    >
                      <Trash2 className="h-3 w-3" aria-hidden="true" />
                    </button>
                  </div>
                </div>

                {section.sectionType === "amenities_strip" ? (
                  <>
                    <select
                      aria-label={`Icon for item ${idx + 1}`}
                      value={String(item.icon ?? "Sparkles")}
                      onChange={(e) => updateItem(idx, { icon: e.target.value })}
                      className={adminSelectClass}
                    >
                      {APPROVED_ICON_OPTIONS.map((ic) => (
                        <option key={ic} value={ic}>
                          {ic}
                        </option>
                      ))}
                    </select>
                    <input
                      placeholder="Short label"
                      aria-label={`Label for item ${idx + 1}`}
                      value={String(item.label ?? "")}
                      onChange={(e) => updateItem(idx, { label: e.target.value })}
                      className={adminInputClass}
                    />
                  </>
                ) : (
                  <>
                    <input
                      placeholder="Item title"
                      aria-label={`Title for item ${idx + 1}`}
                      value={String(item.title ?? "")}
                      onChange={(e) => updateItem(idx, { title: e.target.value })}
                      className={adminInputClass}
                    />
                    <textarea
                      rows={2}
                      placeholder="Description"
                      aria-label={`Description for item ${idx + 1}`}
                      value={String(item.description ?? "")}
                      onChange={(e) => updateItem(idx, { description: e.target.value })}
                      className={adminTextareaClass}
                    />
                    <select
                      aria-label={`Image for item ${idx + 1}`}
                      value={typeof item.mediaAssetId === "string" ? item.mediaAssetId : ""}
                      onChange={(e) =>
                        updateItem(idx, { mediaAssetId: e.target.value || undefined })
                      }
                      className={adminSelectClass}
                    >
                      <option value="">No image</option>
                      {mediaOptions.map((m) => (
                        <option key={m.id} value={m.id}>
                          {(m.caption || m.alt || m.url).slice(0, 40)}
                        </option>
                      ))}
                    </select>
                    <div className="grid grid-cols-2 gap-2">
                      <input
                        placeholder="Link label"
                        value={String(item.linkLabel ?? "")}
                        onChange={(e) => updateItem(idx, { linkLabel: e.target.value })}
                        className={adminInputClass}
                      />
                      <input
                        placeholder="/rooms"
                        value={String(item.linkHref ?? "")}
                        onChange={(e) => updateItem(idx, { linkHref: e.target.value })}
                        className={adminInputClass}
                      />
                    </div>
                  </>
                )}
              </div>
            ))}
            <button
              type="button"
              onClick={() =>
                updateContent({
                  items: [
                    ...items,
                    section.sectionType === "amenities_strip"
                      ? { id: makeItemId(), icon: "Sparkles", label: "New Highlight" }
                      : { id: makeItemId(), title: "New Item", description: "" },
                  ],
                })
              }
              className={adminSecondaryBtnClass}
            >
              <Plus className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Add Item</span>
            </button>
          </div>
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
