export default function PublicLoading() {
  return (
    <div
      className="min-h-[65vh] bg-[#F8F5EE] pt-28 pb-16 px-5 sm:px-6 md:px-8"
      role="status"
      aria-live="polite"
      aria-label="Loading page"
    >
      <div className="max-w-[1280px] mx-auto space-y-8 animate-pulse">
        <div className="space-y-3 max-w-2xl">
          <div className="h-3.5 w-32 rounded-[4px] bg-[#E6D4B7]/60" />
          <div className="h-10 sm:h-12 w-3/4 rounded-[4px] bg-[#263E32]/12" />
          <div className="h-4 w-full max-w-xl rounded-[4px] bg-[#E6D4B7]/50" />
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {[0, 1, 2].map((i) => (
            <div
              key={i}
              className="aspect-[4/3] rounded-[6px] bg-[#E6D4B7]/35"
            />
          ))}
        </div>
      </div>
    </div>
  );
}
