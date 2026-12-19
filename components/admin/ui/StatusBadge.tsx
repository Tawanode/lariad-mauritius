type StatusVariant =
  | "published"
  | "draft"
  | "archived"
  | "active"
  | "inactive"
  | "private_draft"
  | "public_published"
  | "admin_export"
  | "primary"
  | "unpublished_changes"
  | "enquiry_only"
  | "unmapped"
  | "mapped";

const STYLES: Record<StatusVariant, { bg: string; label: string }> = {
  published: {
    bg: "bg-[#263E32]/12 text-[#263E32] border-[#263E32]/25",
    label: "Published",
  },
  draft: {
    bg: "bg-[#E6D4B7]/45 text-[#5A4728] border-[#C9B18A]",
    label: "Draft",
  },
  archived: {
    bg: "bg-[#62685F]/12 text-[#4B5048] border-[#62685F]/25",
    label: "Archived",
  },
  active: {
    bg: "bg-[#263E32]/12 text-[#263E32] border-[#263E32]/25",
    label: "Active",
  },
  inactive: {
    bg: "bg-[#62685F]/12 text-[#4B5048] border-[#62685F]/25",
    label: "Inactive",
  },
  private_draft: {
    bg: "bg-[#E6D4B7]/45 text-[#5A4728] border-[#C9B18A]",
    label: "Private Draft",
  },
  public_published: {
    bg: "bg-[#263E32]/12 text-[#263E32] border-[#263E32]/25",
    label: "Public",
  },
  admin_export: {
    bg: "bg-[#62685F]/12 text-[#4B5048] border-[#62685F]/25",
    label: "Export",
  },
  primary: {
    bg: "bg-[#263E32] text-[#F8F5EE] border-[#263E32]",
    label: "Primary",
  },
  unpublished_changes: {
    bg: "bg-[#B87D3B]/15 text-[#7A4B16] border-[#B87D3B]/35",
    label: "Unpublished Changes",
  },
  enquiry_only: {
    bg: "bg-[#F8F5EE] text-[#232923] border-[#E6D4B7]",
    label: "Enquiry Only",
  },
  unmapped: {
    bg: "bg-[#F8F5EE] text-[#62685F] border-[#E6D4B7]",
    label: "Not Mapped",
  },
  mapped: {
    bg: "bg-[#263E32]/12 text-[#263E32] border-[#263E32]/25",
    label: "Mapped",
  },
};

export function StatusBadge({
  status,
  label,
}: {
  status: StatusVariant;
  label?: string;
}) {
  const cfg = STYLES[status] ?? STYLES.draft;
  return (
    <span
      className={`inline-flex items-center whitespace-nowrap rounded-[4px] border px-2 py-0.5 text-[11px] font-semibold tracking-[0.02em] ${cfg.bg}`}
    >
      {label ?? cfg.label}
    </span>
  );
}
