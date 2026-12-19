"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AlertCircle, CheckCircle2, Loader2 } from "lucide-react";
import { createSupabaseBrowserClient } from "@/lib/supabase/browser";

interface ResetPasswordFormProps {
  supabaseConfigured: boolean;
}

export default function ResetPasswordForm({
  supabaseConfigured,
}: ResetPasswordFormProps) {
  const router = useRouter();
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [updated, setUpdated] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError(null);

    if (!supabaseConfigured) {
      setError(
        "Supabase authentication is not configured yet. Configure the new project credentials first."
      );
      return;
    }

    if (password.length < 10) {
      setError("Please choose a password with at least 10 characters.");
      return;
    }
    if (password !== confirmPassword) {
      setError("Passwords do not match.");
      return;
    }

    setIsSubmitting(true);
    try {
      const supabase = createSupabaseBrowserClient();
      const { error: updateError } = await supabase.auth.updateUser({
        password,
      });

      if (updateError) {
        setError(
          "Your recovery session may have expired. Please request a new password reset link."
        );
        setIsSubmitting(false);
        return;
      }

      setUpdated(true);
      window.setTimeout(() => {
        router.replace("/admin/login");
      }, 1500);
    } catch {
      setError("Unable to update password right now. Please try again.");
    } finally {
      setIsSubmitting(false);
    }
  };

  if (updated) {
    return (
      <div
        role="status"
        className="flex items-start gap-2.5 rounded-[6px] border border-[#263E32]/25 bg-[#F8F5EE] px-4 py-3.5 text-sm text-[#232923]"
      >
        <CheckCircle2
          className="w-4 h-4 shrink-0 mt-0.5 text-[#263E32]"
          aria-hidden="true"
        />
        <p>Your password has been updated. Redirecting to sign in...</p>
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
          htmlFor="new-password"
          className="block text-[13px] font-medium text-[#232923]"
        >
          New Password
        </label>
        <input
          id="new-password"
          type="password"
          autoComplete="new-password"
          required
          minLength={10}
          disabled={!supabaseConfigured || isSubmitting}
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          placeholder="Minimum 10 characters"
          className="w-full h-11 rounded-[4px] border border-[#D9CEB8] bg-[#F8F5EE]/50 px-3.5 text-sm text-[#232923] placeholder:text-[#62685F]/75 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#263E32] focus-visible:border-[#263E32] disabled:opacity-60"
        />
      </div>

      <div className="space-y-1.5">
        <label
          htmlFor="confirm-password"
          className="block text-[13px] font-medium text-[#232923]"
        >
          Confirm New Password
        </label>
        <input
          id="confirm-password"
          type="password"
          autoComplete="new-password"
          required
          minLength={10}
          disabled={!supabaseConfigured || isSubmitting}
          value={confirmPassword}
          onChange={(e) => setConfirmPassword(e.target.value)}
          placeholder="Re-enter your new password"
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
        <span>Update Password</span>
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
