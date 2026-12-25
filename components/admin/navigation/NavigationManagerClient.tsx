"use client";

import { useState } from "react";
import { Plus, Trash2, ArrowUp, ArrowDown, Save, Send, AlertTriangle } from "lucide-react";
import type { AdminNavigationRow } from "@/lib/admin/phase3b-types";
import {
  saveNavigationDraftAction,
  publishNavigationAction,
} from "@/app/(admin)/admin/navigation/actions";
import { PageHeader } from "@/components/admin/ui/PageHeader";
import { StatusBadge } from "@/components/admin/ui/StatusBadge";
import {
  FormSection,
  adminInputClass,
  adminPrimaryBtnClass,
  adminSecondaryBtnClass,
  adminSelectClass,
} from "@/components/admin/ui/FormPrimitives";
import { useToast } from "@/components/admin/ui/ToastProvider";
import { EntityFrenchTranslationsPanel } from "@/components/admin/ui/EntityFrenchTranslationsPanel";

export function NavigationManagerClient({
  initialItems,
  hasUnpublishedChanges,
}: {
  initialItems: AdminNavigationRow[];
  hasUnpublishedChanges: boolean;
}) {
  const { pushToast } = useToast();
  const [items, setItems] = useState<AdminNavigationRow[]>(initialItems);
  const [busy, setBusy] = useState(false);

  const locations: Array<{ key: AdminNavigationRow["location"]; label: string }> = [
    { key: "header", label: "Header Navigation" },
    { key: "footer_explore", label: "Footer — Explore" },
    { key: "footer_legal", label: "Footer — Legal" },
  ];

  const move = (location: AdminNavigationRow["location"], idx: number, delta: number) => {
    const locItems = items.filter((i) => i.location === location);
    const other = items.filter((i) => i.location !== location);
    const nextIdx = idx + delta;
    if (nextIdx < 0 || nextIdx >= locItems.length) return;
    const copy = [...locItems];
    const [moved] = copy.splice(idx, 1);
    copy.splice(nextIdx, 0, moved);
    setItems([...other, ...copy.map((c, i) => ({ ...c, sortOrder: i }))]);
  };

  const toPayload = () =>
    items.map((item, idx) => ({
      id: /^[0-9a-f-]{36}$/i.test(item.id) ? item.id : null,
      location: item.location,
      label: item.label,
      href: item.href,
      sortOrder: idx,
      isVisible: item.isVisible,
    }));

  return (
    <div className="space-y-5">
      <PageHeader
        breadcrumbs={[{ label: "Dashboard", href: "/admin" }, { label: "Navigation" }]}
        title="Navigation Management"
        subtitle="Update header, footer, and legal menus without redeployment. Unsafe URL protocols are blocked."
        badge={hasUnpublishedChanges ? <StatusBadge status="unpublished_changes" /> : undefined}
        actions={
          <>
            <button
              type="button"
              disabled={busy}
              onClick={async () => {
                setBusy(true);
                const r = await saveNavigationDraftAction(toPayload());
                setBusy(false);
                if (!r.ok) pushToast({ tone: "error", title: "Save failed", description: r.error });
                else pushToast({ tone: "success", title: "Navigation draft saved" });
              }}
              className={adminSecondaryBtnClass}
            >
              <Save className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Save Draft</span>
            </button>
            <button
              type="button"
              disabled={busy}
              onClick={async () => {
                setBusy(true);
                const r = await publishNavigationAction(toPayload());
                setBusy(false);
                if (!r.ok) pushToast({ tone: "error", title: "Publish failed", description: r.error });
                else {
                  pushToast({ tone: "success", title: "Navigation published" });
                }
              }}
              className={adminPrimaryBtnClass}
            >
              <Send className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Publish</span>
            </button>
          </>
        }
      />

      {locations.map(({ key, label }) => {
        const groupItems = items.filter((i) => i.location === key);
        return (
          <FormSection
            key={key}
            title={label}
            actions={
              <button
                type="button"
                onClick={() =>
                  setItems((prev) => [
                    ...prev,
                    {
                      id: `new-${Date.now()}`,
                      location: key,
                      label: "New Link",
                      href: "/",
                      sortOrder: groupItems.length,
                      isVisible: true,
                    },
                  ])
                }
                className={adminSecondaryBtnClass}
              >
                <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Add Link</span>
              </button>
            }
          >
            <div className="space-y-2.5">
              {groupItems.map((item, idx) => (
                <div key={item.id} className="rounded-[4px] border border-[#E6D4B7] p-3 space-y-2">
                  <div className="grid grid-cols-1 sm:grid-cols-12 gap-2 items-center">
                    <input
                      value={item.label}
                      onChange={(e) =>
                        setItems((prev) =>
                          prev.map((x) => (x.id === item.id ? { ...x, label: e.target.value } : x))
                        )
                      }
                      aria-label="Menu label"
                      className={`${adminInputClass} sm:col-span-4`}
                    />
                    <input
                      value={item.href}
                      onChange={(e) =>
                        setItems((prev) =>
                          prev.map((x) => (x.id === item.id ? { ...x, href: e.target.value } : x))
                        )
                      }
                      aria-label="Menu URL"
                      className={`${adminInputClass} sm:col-span-4 font-mono text-xs`}
                    />
                    <select
                      value={item.isVisible ? "yes" : "no"}
                      onChange={(e) =>
                        setItems((prev) =>
                          prev.map((x) =>
                            x.id === item.id ? { ...x, isVisible: e.target.value === "yes" } : x
                          )
                        )
                      }
                      className={`${adminSelectClass} sm:col-span-2`}
                    >
                      <option value="yes">Visible</option>
                      <option value="no">Hidden</option>
                    </select>
                    <div className="sm:col-span-2 flex justify-end gap-1">
                      <button type="button" disabled={idx === 0} onClick={() => move(key, idx, -1)} className="p-1.5 text-[#263E32] disabled:opacity-30 cursor-pointer" aria-label="Move up">
                        <ArrowUp className="h-4 w-4" aria-hidden="true" />
                      </button>
                      <button type="button" disabled={idx === groupItems.length - 1} onClick={() => move(key, idx, 1)} className="p-1.5 text-[#263E32] disabled:opacity-30 cursor-pointer" aria-label="Move down">
                        <ArrowDown className="h-4 w-4" aria-hidden="true" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setItems((prev) => prev.filter((x) => x.id !== item.id))}
                        className="p-1.5 text-[#9E3A2A] cursor-pointer"
                        aria-label="Remove link"
                      >
                        <Trash2 className="h-4 w-4" aria-hidden="true" />
                      </button>
                    </div>
                  </div>
                  {item.warning && (
                    <p className="inline-flex items-center gap-1 text-[11px] text-[#9E3A2A]">
                      <AlertTriangle className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>{item.warning}</span>
                    </p>
                  )}
                  <EntityFrenchTranslationsPanel
                    entityType="navigation_item"
                    entityId={item.id}
                    title={`French Label (FR) — ${item.label}`}
                    canPublish
                    fields={[{ fieldName: "label", label: "Menu Label", enValue: item.label }]}
                  />
                </div>
              ))}
            </div>
          </FormSection>
        );
      })}
    </div>
  );
}
