import type { Metadata } from "next";
import { VanillaOrchidLogo } from "@/components/global/VanillaOrchidLogo";
import { isSupabaseConfigured } from "@/lib/env";
import ForgotPasswordForm from "@/components/admin/ForgotPasswordForm";

export const metadata: Metadata = {
  title: "Forgot Password",
};

export default function ForgotPasswordPage() {
  return (
    <div className="min-h-screen flex flex-col items-center justify-center px-4 py-12 bg-[#F8F5EE]">
      <div className="w-full max-w-[420px] rounded-[8px] border border-[#E6D4B7] bg-white p-7 sm:p-8">
        <div className="flex flex-col items-center text-center mb-7">
          <div className="w-11 h-11 rounded-[6px] bg-[#263E32] flex items-center justify-center mb-4">
            <VanillaOrchidLogo className="w-5 h-5 text-[#E6D4B7]" aria-hidden="true" />
          </div>
          <h1 className="text-xl font-semibold text-[#232923] tracking-[-0.01em]">
            Reset Your Password
          </h1>
          <p className="text-xs sm:text-[13px] text-[#62685F] mt-1">
            Enter your administrator email address to receive a recovery link.
          </p>
        </div>

        <ForgotPasswordForm supabaseConfigured={isSupabaseConfigured()} />
      </div>
    </div>
  );
}
