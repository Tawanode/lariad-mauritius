"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { Compass, Plus, Pencil, Star } from "lucide-react";
import type { AdminExperienceListItem } from "@/lib/admin/phase3b-types";
import { PageHeader } from "@/components/admin/ui/PageHeader";
import { StatusBadge } from "@/components/admin/ui/StatusBadge";
import { EmptyState } from "@/components/admin/ui/EmptyState";
import {
  SearchInput,
  adminPrimaryBtnClass,
  adminSelectClass,
} from "@/components/admin/ui/FormPrimitives";

export function ExperiencesListClient({
  initialExperiences,
  isSuperAdmin,
}: {
  initialExperiences: AdminExperienceListItem[];
  isSuperAdmin: boolean;
}) {
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [catFilter, setCatFilter] = useState("all");

  const categories = useMemo(
    () =>
      Array.from(
        new Set(initialExperiences.map((e) => e.category).filter(Boolean) as string[])
      ).sort(),
    [initialExperiences]
  );

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return initialExperiences.filter((e) => {
      if (statusFilter !== "all" && e.status !== statusFilter) return false;
      if (catFilter !== "all" && e.category !== catFilter) return false;
      if (!q) return true;
      return (
        e.title.toLowerCase().includes(q) ||
        (e.category ?? "").toLowerCase().includes(q) ||
        (e.locationLabel ?? "").toLowerCase().includes(q)
      );
    });
  }, [initialExperiences, search, statusFilter, catFilter]);

  return (
    <div className="space-y-5">
      <PageHeader
        breadcrumbs={[{ label: "Dashboard", href: "/admin" }, { label: "Experiences" }]}
        title="Island Experiences"
        subtitle="Manage verified Tahiti attractions, transit details, and property associations."
        actions={
          isSuperAdmin ? (
            <Link href="/admin/experiences/new" className={adminPrimaryBtnClass}>
              <Plus className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Add Experience</span>
            </Link>
          ) : undefined
        }
      />

      <div className="flex flex-col sm:flex-row gap-3">
        <SearchInput value={search} onChange={setSearch} placeholder="Search experiences…" />
        <select value={catFilter} onChange={(e) => setCatFilter(e.target.value)} className={`${adminSelectClass} sm:w-48`}>
          <option value="all">All categories</option>
          {categories.map((c) => <option key={c} value={c}>{c}</option>)}
        </select>
        <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} className={`${adminSelectClass} sm:w-40`}>
          <option value="all">All statuses</option>
          <option value="published">Published</option>
          <option value="draft">Draft</option>
          <option value="archived">Archived</option>
        </select>
      </div>

      {filtered.length === 0 ? (
        <EmptyState
          icon={Compass}
          title="No experiences found"
          description="Add a verified local attraction or adjust your filters."
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {filtered.map((exp) => (
            <div key={exp.id} className="overflow-hidden rounded-[6px] border border-[#E6D4B7] bg-white flex flex-col">
              <div className="aspect-[16/9] w-full bg-[#F8F5EE] overflow-hidden">
                {exp.imageUrl ? (
                  <img src={exp.imageUrl} alt={exp.imageAlt} loading="lazy" decoding="async" className="h-full w-full object-cover" />
                ) : null}
              </div>
              <div className="p-4 flex-1 flex flex-col justify-between gap-3">
                <div className="space-y-1.5">
                  <div className="flex items-start justify-between gap-2">
                    <h2 className="text-sm font-semibold text-[#232923]">{exp.title}</h2>
                    {exp.isFeatured && <Star className="h-4 w-4 text-[#B87D3B] shrink-0" aria-label="Featured" />}
                  </div>
                  <p className="text-xs text-[#62685F]">
                    {[exp.category, exp.distanceLabel, exp.travelTimeLabel].filter(Boolean).join(" · ") || "—"}
                  </p>
                  <div className="flex flex-wrap gap-1 pt-1">
                    <StatusBadge status={exp.status} />
                    {exp.hasUnpublishedChanges && exp.status === "published" && (
                      <StatusBadge status="unpublished_changes" label="Draft Pending" />
                    )}
                  </div>
                </div>
                <div className="flex items-center justify-between pt-2 border-t border-[#F8F5EE]">
                  <span className="text-[11px] text-[#62685F]">
                    {exp.propertyLinks.length} {exp.propertyLinks.length === 1 ? "property" : "properties"}
                  </span>
                  <Link href={`/admin/experiences/${exp.id}`} className="inline-flex items-center gap-1 text-xs font-semibold text-[#263E32] hover:underline">
                    <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Edit</span>
                  </Link>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
