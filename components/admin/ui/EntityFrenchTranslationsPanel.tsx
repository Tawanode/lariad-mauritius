"use client";

import { useEffect, useState } from "react";
import {
  ChevronDown,
  ChevronRight,
  Languages,
  Loader2,
  Lock,
  Save,
  Send,
  Unlock,
} from "lucide-react";
import {
  loadEntityTranslationsAction,
  saveEntityTranslationsAction,
  type BilingualEntityType,
} from "@/lib/admin/bilingual-actions";
import { translateAdminText } from "@/lib/admin/local-translator";
import { translateText } from "@/lib/i18n/translations";
import {
  FormField,
  adminInputClass,
  adminPrimaryBtnClass,
  adminSecondaryBtnClass,
  adminTextareaClass,
} from "@/components/admin/ui/FormPrimitives";
import { useToast } from "@/components/admin/ui/ToastProvider";

export interface BilingualFieldDef {
  fieldName: string;
  label: string;
  enValue: string;
  multiline?: boolean;
}

export function EntityFrenchTranslationsPanel({
  entityType,
  entityId,
  title = "French Translation (FR)",
  fields,
  canPublish = true,
  defaultOpen = false,
}: {
  entityType: BilingualEntityType;
  entityId: string | null | undefined;
  title?: string;
  fields: BilingualFieldDef[];
  canPublish?: boolean;
  defaultOpen?: boolean;
}) {
  const { pushToast } = useToast();
  const [open, setOpen] = useState(defaultOpen);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [translating, setTranslating] = useState(false);
  const [values, setValues] = useState<Record<string, string>>({});
  const [published, setPublished] = useState<Record<string, string>>({});
  const [locked, setLocked] = useState(false);

  const isValidUuid =
    typeof entityId === "string" &&
    /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(
      entityId
    );

  useEffect(() => {
    if (!open || !isValidUuid || !entityId) return;
    let active = true;
    setLoading(true);
    void loadEntityTranslationsAction({
      entityType,
      entityId,
      locale: "fr",
    }).then((res) => {
      if (!active) return;
      setLoading(false);
      if (res.ok) {
        setValues({ ...res.published, ...res.drafts });
        setPublished(res.published);
        setLocked(Object.values(res.locked).some(Boolean));
      }
    });
    return () => {
      active = false;
    };
  }, [open, isValidUuid, entityType, entityId]);

  if (!isValidUuid || !entityId) {
    return (
      <div className="rounded-[6px] border border-[#E6D4B7] bg-[#F8F5EE]/50 px-3.5 py-2.5 text-xs text-[#62685F]">
        Save this record first to manage its independent French (FR) translations.
      </div>
    );
  }

  const handleLocalTranslate = async () => {
    if (locked) {
      pushToast({
        tone: "error",
        title: "Translation is locked",
        description: "Unlock before running automatic translation.",
      });
      return;
    }
    setTranslating(true);
    const next = { ...values };
    let errorMsg: string | null = null;
    for (const f of fields) {
      if (!f.enValue.trim()) continue;
      const res = await translateAdminText({
        text: f.enValue,
        sourceLocale: "en",
        targetLocale: "fr",
        allowCloudflareFallback: false,
      });
      if (res.ok) {
        next[f.fieldName] = res.text;
      } else if (!errorMsg) {
        errorMsg = res.error ?? "Local translation unavailable.";
      }
    }
    setValues(next);
    setTranslating(false);
    if (errorMsg) {
      pushToast({ tone: "error", title: "Local translation note", description: errorMsg });
    } else {
      pushToast({
        tone: "success",
        title: "Translated to French",
        description: "Review and save draft or publish when ready.",
      });
    }
  };

  const handleSave = async (publishNow: boolean) => {
    const entries = fields
      .map((f) => ({
        fieldName: f.fieldName,
        value: (values[f.fieldName] ?? "").trim(),
        translationLocked: locked,
      }))
      .filter((e) => e.value.length > 0);

    if (entries.length === 0) {
      pushToast({
        tone: "error",
        title: "Nothing to save",
        description: "Enter at least one French translation field first.",
      });
      return;
    }

    setSaving(true);
    const res = await saveEntityTranslationsAction({
      entityType,
      entityId,
      locale: "fr",
      entries,
      publishNow,
    });
    setSaving(false);
    if (!res.ok) {
      pushToast({ tone: "error", title: "Save failed", description: res.error });
      return;
    }
    if (publishNow) {
      const nextPub = { ...published };
      for (const e of entries) nextPub[e.fieldName] = e.value;
      setPublished(nextPub);
    }
    pushToast({
      tone: "success",
      title: publishNow ? "French translation published" : "French translation draft saved",
    });
  };

  const hasPublishedFr = Object.values(published).some((v) => v.trim().length > 0);

  return (
    <div className="rounded-[6px] border border-[#E6D4B7] bg-white overflow-hidden">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        className="w-full flex items-center justify-between gap-2 px-3.5 py-2.5 bg-[#F8F5EE]/80 text-left cursor-pointer"
      >
        <div className="flex items-center gap-2">
          <Languages className="h-4 w-4 text-[#263E32]" aria-hidden="true" />
          <span className="text-xs font-semibold text-[#232923]">{title}</span>
          {hasPublishedFr && (
            <span className="rounded bg-[#263E32]/10 px-1.5 py-0.5 text-[10px] font-medium text-[#263E32]">
              FR Published
            </span>
          )}
        </div>
        {open ? (
          <ChevronDown className="h-4 w-4 text-[#62685F]" aria-hidden="true" />
        ) : (
          <ChevronRight className="h-4 w-4 text-[#62685F]" aria-hidden="true" />
        )}
      </button>

      {open && (
        <div className="p-3.5 space-y-3 border-t border-[#E6D4B7]/70">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <button
              type="button"
              disabled={translating || loading}
              onClick={handleLocalTranslate}
              className={adminSecondaryBtnClass}
            >
              {translating ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
              ) : (
                <Languages className="h-3.5 w-3.5" aria-hidden="true" />
              )}
              <span translate="no" className="notranslate">
                {translating ? "Translating…" : "Translate EN → FR (Chrome Local)"}
              </span>
            </button>

            <button
              type="button"
              onClick={() => setLocked((v) => !v)}
              className={`inline-flex items-center gap-1 rounded-[4px] border px-2 py-1 text-[11px] font-semibold cursor-pointer ${
                locked
                  ? "border-[#263E32] bg-[#263E32] text-[#F8F5EE]"
                  : "border-[#E6D4B7] bg-white text-[#62685F]"
              }`}
            >
              {locked ? (
                <Lock className="h-3 w-3" aria-hidden="true" />
              ) : (
                <Unlock className="h-3 w-3" aria-hidden="true" />
              )}
              <span>{locked ? "Locked" : "Lock FR"}</span>
            </button>
          </div>

          {loading ? (
            <p className="text-xs text-[#62685F]">Loading saved French translations…</p>
          ) : (
            <div className="space-y-2.5">
              {fields.map((f) => {
                const fallbackFr = translateText(f.enValue, "fr");
                return (
                  <FormField
                    key={f.fieldName}
                    label={`${f.label} (FR)`}
                    htmlFor={`fr-${entityType}-${entityId}-${f.fieldName}`}
                  >
                    {f.multiline ? (
                      <textarea
                        id={`fr-${entityType}-${entityId}-${f.fieldName}`}
                        rows={3}
                        placeholder={fallbackFr || `${f.label} en français…`}
                        value={values[f.fieldName] ?? ""}
                        onChange={(e) =>
                          setValues((prev) => ({
                            ...prev,
                            [f.fieldName]: e.target.value,
                          }))
                        }
                        className={adminTextareaClass}
                      />
                    ) : (
                      <input
                        id={`fr-${entityType}-${entityId}-${f.fieldName}`}
                        placeholder={fallbackFr || `${f.label} en français…`}
                        value={values[f.fieldName] ?? ""}
                        onChange={(e) =>
                          setValues((prev) => ({
                            ...prev,
                            [f.fieldName]: e.target.value,
                          }))
                        }
                        className={adminInputClass}
                      />
                    )}
                  </FormField>
                );
              })}
            </div>
          )}

          <div className="flex flex-wrap items-center justify-end gap-2 pt-2 border-t border-[#F8F5EE]">
            <button
              type="button"
              disabled={saving || loading}
              onClick={() => void handleSave(false)}
              className={adminSecondaryBtnClass}
            >
              <Save className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Save FR Draft</span>
            </button>
            {canPublish && (
              <button
                type="button"
                disabled={saving || loading}
                onClick={() => void handleSave(true)}
                className={adminPrimaryBtnClass}
              >
                <Send className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Publish FR</span>
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
