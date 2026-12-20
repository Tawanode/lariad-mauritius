"use client";

import { useMemo, useState } from "react";
import { ClipboardList } from "lucide-react";
import type { AdminActivityRow } from "@/lib/admin/phase3b-types";
import { PageHeader } from "@/components/admin/ui/PageHeader";
import { EmptyState } from "@/components/admin/ui/EmptyState";
import { Pagination, SearchInput, adminSelectClass } from "@/components/admin/ui/FormPrimitives";

const LOGS_PAGE_SIZE = 25;

export function ActivityLogsClient({
  logs,
}: {
  logs: AdminActivityRow[];
}) {
  const [search, setSearch] = useState("");
  const [entityFilter, setEntityFilter] = useState("all");
  const [page, setPage] = useState(1);

  const entityTypes = useMemo(
    () => Array.from(new Set(logs.map((l) => l.entityType))).sort(),
    [logs]
  );

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return logs.filter((l) => {
      if (entityFilter !== "all" && l.entityType !== entityFilter) return false;
      if (!q) return true;
      return (
        l.action.toLowerCase().includes(q) ||
        l.actorLabel.toLowerCase().includes(q) ||
        l.entityType.toLowerCase().includes(q) ||
        (l.propertyName ?? "").toLowerCase().includes(q)
      );
    });
  }, [logs, search, entityFilter]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / LOGS_PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const paginated = useMemo(
    () =>
      filtered.slice(
        (safePage - 1) * LOGS_PAGE_SIZE,
        safePage * LOGS_PAGE_SIZE
      ),
    [filtered, safePage]
  );

  return (
    <div className="space-y-5">
      <PageHeader
        breadcrumbs={[{ label: "Dashboard", href: "/admin" }, { label: "Activity Logs" }]}
        title="Administrative Activity Logs"
        subtitle="Immutable read-only audit trail. Secrets, tokens, and unnecessary guest personal data are excluded."
      />

      <div className="flex flex-col sm:flex-row gap-3">
        <SearchInput
          value={search}
          onChange={(next) => {
            setSearch(next);
            setPage(1);
          }}
          placeholder="Search actor, action, or property…"
        />
        <select
          value={entityFilter}
          onChange={(e) => {
            setEntityFilter(e.target.value);
            setPage(1);
          }}
          className={`${adminSelectClass} sm:w-48`}
        >
          <option value="all">All modules</option>
          {entityTypes.map((et) => <option key={et} value={et}>{et}</option>)}
        </select>
      </div>

      {filtered.length === 0 ? (
        <EmptyState icon={ClipboardList} title="No activity records match" description="Administrative actions performed inside your permitted scope appear here automatically." />
      ) : (
        <div className="space-y-3">
          <div className="overflow-x-auto rounded-[6px] border border-[#E6D4B7] bg-white">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-[#E6D4B7] bg-[#F8F5EE]/60 text-[11px] uppercase tracking-[0.08em] text-[#62685F]">
                  <th className="px-4 py-3">Timestamp</th>
                  <th className="px-4 py-3">Administrator</th>
                  <th className="px-4 py-3">Action</th>
                  <th className="px-4 py-3">Module</th>
                  <th className="px-4 py-3">Property</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F8F5EE]">
                {paginated.map((l) => (
                  <tr key={l.id} className="hover:bg-[#F8F5EE]/40">
                    <td className="px-4 py-2.5 text-[#62685F] whitespace-nowrap">
                      {new Date(l.createdAt).toLocaleString("en-GB")}
                    </td>
                    <td className="px-4 py-2.5 font-medium text-[#232923]">{l.actorLabel}</td>
                    <td className="px-4 py-2.5 font-semibold text-[#263E32]">
                      {l.action.replace(/_/g, " ")}
                    </td>
                    <td className="px-4 py-2.5 text-[#62685F]">{l.entityType}</td>
                    <td className="px-4 py-2.5 text-[#62685F]">{l.propertyName || "Global"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <Pagination
            page={safePage}
            totalPages={totalPages}
            onPageChange={setPage}
          />
        </div>
      )}
    </div>
  );
}
