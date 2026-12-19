import type { LucideIcon } from "lucide-react";

interface EmptyStateProps {
  icon: LucideIcon;
  title: string;
  description: string;
  action?: React.ReactNode;
}

export function EmptyState({
  icon: Icon,
  title,
  description,
  action,
}: EmptyStateProps) {
  return (
    <div className="flex flex-col items-center justify-center rounded-[6px] border border-dashed border-[#C9B18A] bg-white px-6 py-12 text-center">
      <div className="mb-3 flex h-11 w-11 items-center justify-center rounded-full bg-[#F8F5EE] text-[#263E32]">
        <Icon className="h-5 w-5" aria-hidden="true" />
      </div>
      <h3 className="text-sm font-semibold text-[#232923]">{title}</h3>
      <p className="mt-1.5 max-w-md text-xs sm:text-sm text-[#62685F] leading-[1.55]">
        {description}
      </p>
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}
