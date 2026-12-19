"use client";

import { useBookingModal } from "@/components/global/BookingContext";
import { cn } from "@/lib/utils";

interface RoomBookingButtonProps {
  label: string;
  roomSelection?: string;
  variant?: "primary" | "vanilla" | "outline-light" | "outline-dark";
  className?: string;
}

export default function RoomBookingButton({
  label,
  roomSelection,
  variant = "primary",
  className,
}: RoomBookingButtonProps) {
  const { openBookingModal } = useBookingModal();

  return (
    <button
      type="button"
      onClick={() => openBookingModal(roomSelection)}
      className={cn(
        "rounded-[4px] px-7 py-3.5 text-xs sm:text-[13px] font-button font-semibold uppercase tracking-[0.14em] transition-colors duration-300 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2",
        variant === "vanilla"
          ? "bg-[#E6D4B7] hover:bg-[#F8F5EE] text-[#263E32] focus-visible:ring-[#E6D4B7] focus-visible:ring-offset-[#263E32]"
          : variant === "outline-light"
            ? "border border-[#E6D4B7]/70 hover:border-[#E6D4B7] bg-transparent hover:bg-[#F8F5EE]/10 text-[#F8F5EE] focus-visible:ring-[#E6D4B7] focus-visible:ring-offset-[#263E32]"
            : variant === "outline-dark"
              ? "border border-[#263E32]/45 hover:border-[#263E32] bg-transparent hover:bg-[#263E32]/6 text-[#263E32] focus-visible:ring-[#263E32] focus-visible:ring-offset-[#F8F5EE]"
              : "bg-[#263E32] hover:bg-[#1C2F26] text-[#F8F5EE] focus-visible:ring-[#263E32] focus-visible:ring-offset-white",
        className
      )}
    >
      {label}
    </button>
  );
}
