"use client";

import { useState } from "react";
import Link from "next/link";
import { AlertCircle, CheckCircle2, Loader2 } from "lucide-react";
import { createSupabaseBrowserClient } from "@/lib/supabase/browser";

interface ForgotPasswordFormProps {
  supabaseConfigured: boolean;
}

export default function ForgotPasswordForm({
  supabaseConfigured,
}: ForgotPasswordFormProps) {
  const [email, setEmail] = useState("");
  const [submitted, setSubmitted] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError(null);

    if (!supabaseConfigured) {
      setError(
        "Supabase authentication is not configured yet. Set the new project credentials before requesting password recovery."
      );
      return;
    }

    const trimmedEmail = email.trim();
    if (!trimmedEmail) {
      setError("Please enter your administrator email address.");
      return;
    }

    setIsSubmitting(true);
    try {
      const supabase = createSupabaseBrowserClient();
      const redirectTo = `${window.location.origin}/admin/auth/callback?next=/admin/reset-password`;
      await supabase.auth.resetPasswordForEmail(trimmedEmail, { redirectTo });
      // Always display generic success message to prevent email enumeration
      setSubmitted(true);
    } catch {
      setError("Unable to process password recovery right now. Please try again.");
    } finally {
      setIsSubmitting(false);
    }
  };

  if (submitted) {
    return (
      <div className="space-y-4">
        <div
          role="status"
          className="flex items-start gap-2.5 rounded-[6px] border border-[#263E32]/25 bg-[#F8F5EE] px-4 py-3.5 text-sm text-[#232923]"
        >
          <CheckCircle2
            className="w-4 h-4 shrink-0 mt-0.5 text-[#263E32]"
            aria-hidden="true"
          />
          <p className="leading-[1.6]">
            If an administrator account matches that email address, a password
            recovery link has been sent.
          </p>
        </div>
        <Link
          href="/admin/login"
          className="block text-center text-xs font-semibold uppercase tracking-[0.12em] text-[#263E32] hover:underline underline-offset-4"
        >
          Return to Sign In
        </Link>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} noValidate className="space-y-5">
      {error && (
        <div
          role="alert"
          className="flex items-start gap-2.5 rounded-[6px] border border-[#9E3A2A]/40 bg-[#9E3A2A]/[0.06] px-4 py-3 text-xs sm:text-[13px] text-[#6F2217]"
        >
          <AlertCircle
            className="w-4 h-4 shrink-0 mt-0.5 text-[#9E3A2A]"
            aria-hidden="true"
          />
          <span>{error}</span>
        </div>
      )}

      <div className="space-y-1.5">
        <label
          htmlFor="recovery-email"
          className="block text-[13px] font-medium text-[#232923]"
        >
          Administrator Email Address
        </label>
        <input
          id="recovery-email"
          type="email"
          autoComplete="email"
          required
          disabled={!supabaseConfigured || isSubmitting}
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="admin@yourdomain.com"
          className="w-full h-11 rounded-[4px] border border-[#D9CEB8] bg-[#F8F5EE]/50 px-3.5 text-sm text-[#232923] placeholder:text-[#62685F]/75 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#263E32] focus-visible:border-[#263E32] disabled:opacity-60"
        />
      </div>

      <button
        type="submit"
        disabled={!supabaseConfigured || isSubmitting}
        className="w-full min-h-[46px] inline-flex items-center justify-center gap-2 rounded-[4px] bg-[#263E32] hover:bg-[#1C2F26] disabled:opacity-60 px-6 py-3 text-xs font-semibold uppercase tracking-[0.14em] text-[#F8F5EE] transition-colors cursor-pointer disabled:cursor-not-allowed focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#263E32] focus-visible:ring-offset-2"
      >
        {isSubmitting && (
          <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
        )}
        <span>Send Recovery Link</span>
      </button>

      <div className="text-center">
        <Link
          href="/admin/login"
          className="text-xs font-medium text-[#62685F] hover:text-[#263E32] underline underline-offset-4"
        >
          Back to Sign In
        </Link>
      </div>
    </form>
  );
}
