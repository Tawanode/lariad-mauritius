export function AdminPageSkeleton() {
  return (
    <div
      className="space-y-6 animate-pulse"
      role="status"
      aria-live="polite"
      aria-label="Loading page"
    >
      {/* Header skeleton */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-[#E6D4B7]/70 pb-4">
        <div className="space-y-2">
          <div className="h-7 w-48 rounded-[4px] bg-[#E6D4B7]/60" />
          <div className="h-4 w-72 max-w-full rounded-[4px] bg-[#E6D4B7]/40" />
        </div>
        <div className="flex items-center gap-2">
          <div className="h-9 w-28 rounded-[4px] bg-[#E6D4B7]/50" />
          <div className="h-9 w-24 rounded-[4px] bg-[#263E32]/15" />
        </div>
      </div>

      {/* KPI cards row */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3 sm:gap-4">
        {[0, 1, 2, 3].map((i) => (
          <div
            key={i}
            className="rounded-[6px] border border-[#E6D4B7] bg-white p-4 space-y-2.5"
          >
            <div className="h-3 w-24 rounded-[4px] bg-[#E6D4B7]/50" />
            <div className="h-7 w-14 rounded-[4px] bg-[#263E32]/12" />
          </div>
        ))}
      </div>

      {/* Main content panel skeleton */}
      <div className="rounded-[6px] border border-[#E6D4B7] bg-white overflow-hidden">
        <div className="border-b border-[#E6D4B7]/60 px-5 py-3.5 flex items-center justify-between gap-4">
          <div className="h-9 w-64 max-w-full rounded-[4px] bg-[#F8F5EE]" />
          <div className="h-8 w-24 rounded-[4px] bg-[#E6D4B7]/40" />
        </div>
        <div className="divide-y divide-[#E6D4B7]/40">
          {[0, 1, 2, 3, 4].map((row) => (
            <div key={row} className="px-5 py-3.5 flex items-center justify-between gap-4">
              <div className="flex items-center gap-3 min-w-0 flex-1">
                <div className="h-9 w-12 rounded-[4px] bg-[#E6D4B7]/40 shrink-0" />
                <div className="space-y-1.5 min-w-0 flex-1">
                  <div className="h-4 w-44 max-w-[65%] rounded-[4px] bg-[#263E32]/12" />
                  <div className="h-3 w-28 max-w-[45%] rounded-[4px] bg-[#E6D4B7]/45" />
                </div>
              </div>
              <div className="h-5 w-16 rounded-full bg-[#E6D4B7]/45 shrink-0" />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
