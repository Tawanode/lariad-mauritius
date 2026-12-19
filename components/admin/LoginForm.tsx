"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AlertCircle, Loader2, Lock } from "lucide-react";
import { createSupabaseBrowserClient } from "@/lib/supabase/browser";
import { sanitizeAdminNextPath } from "@/lib/auth/roles";

interface LoginFormProps {
  supabaseConfigured: boolean;
  nextPath?: string;
  reason?: string;
}

const REASON_MESSAGES: Record<string, string> = {
  not_configured:
    "The new Supabase project is not yet connected. Configure NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY to enable administrator sign-in.",
  account_deactivated:
    "This administrator account has been deactivated. Contact a Super Admin to restore access.",
  unauthorized:
    "Your account is not registered as an active administrator for L'Escale Vanille.",
  invalid_link:
    "That sign-in or recovery link is invalid or has expired. Please try again.",
};

export default function LoginForm({
  supabaseConfigured,
  nextPath,
  reason,
}: LoginFormProps) {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const notice = reason ? REASON_MESSAGES[reason] : undefined;

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError(null);

    if (!supabaseConfigured) {
      setError(REASON_MESSAGES.not_configured);
      return;
    }

    const trimmedEmail = email.trim();
    if (!trimmedEmail || !password) {
      setError("Please enter both your email address and password.");
      return;
    }

    setIsSubmitting(true);
    try {
      const supabase = createSupabaseBrowserClient();
      const { error: signInError } = await supabase.auth.signInWithPassword({
        email: trimmedEmail,
        password,
      });

      if (signInError) {
        setError("Invalid email address or password.");
        setIsSubmitting(false);
        return;
      }

      const safeNext = sanitizeAdminNextPath(nextPath);
      router.replace(safeNext);
      router.refresh();
    } catch {
      setError("Unable to reach authentication service. Please try again.");
      setIsSubmitting(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} noValidate className="space-y-5">
      {notice && (
        <div
          role="status"
          className="flex items-start gap-2.5 rounded-[6px] border border-[#E6D4B7] bg-[#F8F5EE] px-4 py-3 text-xs sm:text-[13px] text-[#232923] leading-[1.55]"
        >
          <AlertCircle
            className="w-4 h-4 shrink-0 mt-0.5 text-[#263E32]"
            aria-hidden="true"
          />
          <span>{notice}</span>
        </div>
      )}

      {error && (
        <div
          role="alert"
          aria-live="assertive"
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
          htmlFor="admin-email"
          className="block text-[13px] font-medium text-[#232923]"
        >
          Email Address
        </label>
        <input
          id="admin-email"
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

      <div className="space-y-1.5">
        <div className="flex items-center justify-between gap-2">
          <label
            htmlFor="admin-password"
            className="block text-[13px] font-medium text-[#232923]"
          >
            Password
          </label>
          <Link
            href="/admin/forgot-password"
            className="text-xs font-medium text-[#263E32] hover:underline underline-offset-4"
          >
            Forgot password?
          </Link>
        </div>
        <input
          id="admin-password"
          type="password"
          autoComplete="current-password"
          required
          disabled={!supabaseConfigured || isSubmitting}
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          placeholder="Enter your password"
          className="w-full h-11 rounded-[4px] border border-[#D9CEB8] bg-[#F8F5EE]/50 px-3.5 text-sm text-[#232923] placeholder:text-[#62685F]/75 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#263E32] focus-visible:border-[#263E32] disabled:opacity-60"
        />
      </div>

      <button
        type="submit"
        disabled={!supabaseConfigured || isSubmitting}
        className="w-full min-h-[46px] inline-flex items-center justify-center gap-2 rounded-[4px] bg-[#263E32] hover:bg-[#1C2F26] disabled:opacity-60 px-6 py-3 text-xs font-semibold uppercase tracking-[0.14em] text-[#F8F5EE] transition-colors cursor-pointer disabled:cursor-not-allowed focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#263E32] focus-visible:ring-offset-2"
      >
        {isSubmitting ? (
          <>
            <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
            <span>Signing In...</span>
          </>
        ) : (
          <>
            <Lock className="w-4 h-4" aria-hidden="true" />
            <span>Sign In</span>
          </>
        )}
      </button>

      <p className="text-center text-xs text-[#62685F] leading-[1.6]">
        Access is restricted to invited administrators. Public registration is
        disabled.
      </p>
    </form>
  );
}
