"use client";

import { useMemo, useState } from "react";
import { Plus, HelpCircle, Pencil, Archive, Save, Send, X } from "lucide-react";
import type { AdminPropertyListItem } from "@/lib/admin/types";
import type { AdminFaqRow } from "@/lib/admin/phase3b-types";
import { saveFaqAction, setFaqStatusAction } from "@/app/(admin)/admin/faqs/actions";
import { PageHeader } from "@/components/admin/ui/PageHeader";
import { StatusBadge } from "@/components/admin/ui/StatusBadge";
import { EmptyState } from "@/components/admin/ui/EmptyState";
import { useToast } from "@/components/admin/ui/ToastProvider";
import { EntityFrenchTranslationsPanel } from "@/components/admin/ui/EntityFrenchTranslationsPanel";
import {
  FormField,
  SearchInput,
  adminInputClass,
  adminPrimaryBtnClass,
  adminSecondaryBtnClass,
  adminSelectClass,
  adminTextareaClass,
} from "@/components/admin/ui/FormPrimitives";

export function FaqsClient({
  initialFaqs,
  properties,
  isSuperAdmin,
  canPublish,
}: {
  initialFaqs: AdminFaqRow[];
  properties: AdminPropertyListItem[];
  isSuperAdmin: boolean;
  canPublish: boolean;
}) {
  const { pushToast } = useToast();

  const [search, setSearch] = useState("");
  const [scopeFilter, setScopeFilter] = useState("all");
  const [editing, setEditing] = useState<AdminFaqRow | "new" | null>(null);
  const [pageScope, setPageScope] = useState<"home" | "rooms" | "experiences" | "contact" | "global" | "property">("home");
  const [propertyId, setPropertyId] = useState<string>("");
  const [question, setQuestion] = useState("");
  const [answer, setAnswer] = useState("");
  const [ctaLabel, setCtaLabel] = useState("");
  const [ctaHref, setCtaHref] = useState("");
  const [language, setLanguage] = useState<"en" | "fr">("en");
  const [busy, setBusy] = useState(false);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return initialFaqs.filter((f) => {
      if (scopeFilter !== "all" && f.pageScope !== scopeFilter) return false;
      if (!q) return true;
      return f.question.toLowerCase().includes(q) || f.answer.toLowerCase().includes(q);
    });
  }, [initialFaqs, search, scopeFilter]);

  const openNew = () => {
    setEditing("new");
    setPageScope("home");
    setPropertyId(isSuperAdmin ? "" : properties[0]?.id ?? "");
    setQuestion("");
    setAnswer("");
    setCtaLabel("");
    setCtaHref("");
    setLanguage("en");
  };

  const openEdit = (f: AdminFaqRow) => {
    setEditing(f);
    setPageScope(f.pageScope as typeof pageScope);
    setPropertyId(f.propertyId ?? "");
    setQuestion(f.question);
    setAnswer(f.answer);
    setCtaLabel(f.ctaLabel ?? "");
    setCtaHref(f.ctaHref ?? "");
    setLanguage(f.language);
  };

  const handleSave = async (publishNow: boolean) => {
    setBusy(true);
    const res = await saveFaqAction(
      editing === "new" ? null : (editing as AdminFaqRow).id,
      {
        propertyId: propertyId || null,
        roomCategoryId: null,
        pageScope,
        category: null,
        question: question.trim(),
        answer: answer.trim(),
        ctaLabel: ctaLabel.trim() || null,
        ctaHref: ctaHref.trim() || null,
        language,
        sortOrder: editing === "new" ? initialFaqs.length : (editing as AdminFaqRow).sortOrder,
      },
      publishNow
    );
    setBusy(false);
    if (!res.ok) {
      pushToast({ tone: "error", title: "Save failed", description: res.error });
      return;
    }
    pushToast({ tone: "success", title: publishNow ? "FAQ published" : "FAQ draft saved" });
    setEditing(null);
      };

  return (
    <div className="space-y-5">
      <PageHeader
        breadcrumbs={[{ label: "Dashboard", href: "/admin" }, { label: "FAQs" }]}
        title="Frequently Asked Questions"
        subtitle="Manage structured plain-text FAQs across pages and properties. Scripts and raw HTML are blocked."
        actions={
          <button type="button" onClick={openNew} className={adminPrimaryBtnClass}>
            <Plus className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Add FAQ</span>
          </button>
        }
      />

      <div className="flex flex-col sm:flex-row gap-3">
        <SearchInput value={search} onChange={setSearch} placeholder="Search questions or answers…" />
        <select value={scopeFilter} onChange={(e) => setScopeFilter(e.target.value)} className={`${adminSelectClass} sm:w-48`}>
          <option value="all">All page scopes</option>
          <option value="home">Homepage</option>
          <option value="rooms">Rooms</option>
          <option value="experiences">Experiences</option>
          <option value="contact">Contact</option>
          <option value="property">Property</option>
          <option value="global">Global</option>
        </select>
      </div>

      {editing && (
        <div className="rounded-[6px] border border-[#263E32]/30 bg-white p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold text-[#232923]">
              {editing === "new" ? "New FAQ" : "Edit FAQ"}
            </h2>
            <button type="button" onClick={() => setEditing(null)} aria-label="Close" className="p-1 text-[#62685F]">
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <FormField label="Page Scope">
              <select value={pageScope} onChange={(e) => setPageScope(e.target.value as typeof pageScope)} className={adminSelectClass}>
                <option value="home">Homepage</option>
                <option value="rooms">Rooms</option>
                <option value="experiences">Experiences</option>
                <option value="contact">Contact</option>
                <option value="property">Property</option>
                <option value="global">Global</option>
              </select>
            </FormField>
            <FormField label="Property">
              <select value={propertyId} onChange={(e) => setPropertyId(e.target.value)} className={adminSelectClass}>
                {isSuperAdmin && <option value="">Global (all properties)</option>}
                {properties.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
              </select>
            </FormField>
            <FormField label="Language">
              <select value={language} onChange={(e) => setLanguage(e.target.value as "en" | "fr")} className={adminSelectClass}>
                <option value="en">English</option>
                <option value="fr">French</option>
              </select>
            </FormField>
          </div>
          <FormField label="Question" required>
            <input value={question} onChange={(e) => setQuestion(e.target.value)} className={adminInputClass} />
          </FormField>
          <FormField label="Answer" required>
            <textarea rows={3} value={answer} onChange={(e) => setAnswer(e.target.value)} className={adminTextareaClass} />
          </FormField>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <FormField label="Optional Link Label">
              <input value={ctaLabel} onChange={(e) => setCtaLabel(e.target.value)} className={adminInputClass} />
            </FormField>
            <FormField label="Optional Link URL">
              <input value={ctaHref} onChange={(e) => setCtaHref(e.target.value)} placeholder="/contact" className={adminInputClass} />
            </FormField>
          </div>
          <div className="flex justify-end gap-2">
            <button type="button" disabled={busy} onClick={() => void handleSave(false)} className={adminSecondaryBtnClass}>
              <Save className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Save Draft</span>
            </button>
            {canPublish && (
              <button type="button" disabled={busy} onClick={() => void handleSave(true)} className={adminPrimaryBtnClass}>
                <Send className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Publish</span>
              </button>
            )}
          </div>

          <EntityFrenchTranslationsPanel
            entityType="faq"
            entityId={editing === "new" ? null : (editing as AdminFaqRow).id}
            title="FAQ French Translation (FR)"
            canPublish={canPublish}
            fields={[
              { fieldName: "question", label: "Question", enValue: question },
              { fieldName: "answer", label: "Answer", enValue: answer, multiline: true },
              { fieldName: "cta_label", label: "Link Label", enValue: ctaLabel },
            ]}
          />
        </div>
      )}

      {filtered.length === 0 ? (
        <EmptyState icon={HelpCircle} title="No FAQs found" description="Try another search or add a new FAQ entry." />
      ) : (
        <ul className="space-y-2.5">
          {filtered.map((f) => (
            <li key={f.id} className="rounded-[6px] border border-[#E6D4B7] bg-white p-4 space-y-1.5">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-[#232923]">{f.question}</p>
                  <p className="text-[11px] uppercase tracking-[0.08em] text-[#62685F]">
                    {f.pageScope} &middot; {f.propertyName} &middot; {f.language.toUpperCase()}
                  </p>
                </div>
                <div className="flex items-center gap-1.5 shrink-0">
                  <StatusBadge status={f.status} />
                  <button type="button" onClick={() => openEdit(f)} aria-label="Edit FAQ" title="Edit FAQ" className="p-1.5 text-[#263E32] hover:bg-[#F8F5EE] rounded cursor-pointer">
                    <Pencil className="h-4 w-4" aria-hidden="true" />
                  </button>
                  {canPublish && f.status !== "archived" && (
                    <button
                      type="button"
                      onClick={async () => {
                        await setFaqStatusAction(f.id, "archived");
                                              }}
                      aria-label="Archive FAQ"
                      title="Archive FAQ"
                      className="p-1.5 text-[#62685F] hover:text-[#9E3A2A] rounded cursor-pointer"
                    >
                      <Archive className="h-4 w-4" aria-hidden="true" />
                    </button>
                  )}
                </div>
              </div>
              <p className="text-xs text-[#62685F] leading-[1.55]">{f.answer}</p>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
