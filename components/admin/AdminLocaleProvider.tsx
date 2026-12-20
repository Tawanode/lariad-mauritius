"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import {
  ADMIN_LOCALE_COOKIE,
  getAdminDictionary,
  type AdminDictionary,
  type AdminLocale,
} from "@/lib/admin/i18n";

interface AdminLocaleContextValue {
  locale: AdminLocale;
  setLocale: (next: AdminLocale) => void;
  t: AdminDictionary;
}

const AdminLocaleContext = createContext<AdminLocaleContextValue | null>(null);

export function AdminLocaleProvider({
  initialLocale,
  children,
}: {
  initialLocale: AdminLocale;
  children: React.ReactNode;
}) {
  const router = useRouter();
  const [locale, setLocaleState] = useState<AdminLocale>(initialLocale);

  useEffect(() => {
    document.documentElement.lang = locale;
  }, [locale]);

  const setLocale = useCallback(
    (next: AdminLocale) => {
      setLocaleState(next);
      try {
        document.cookie = `${ADMIN_LOCALE_COOKIE}=${next}; Path=/admin; SameSite=Lax; Max-Age=31536000`;
        window.localStorage.setItem(ADMIN_LOCALE_COOKIE, next);
      } catch {
        // Ignore storage restrictions
      }
      router.refresh();
    },
    [router]
  );

  const value = useMemo<AdminLocaleContextValue>(
    () => ({
      locale,
      setLocale,
      t: getAdminDictionary(locale),
    }),
    [locale, setLocale]
  );

  return (
    <AdminLocaleContext.Provider value={value}>
      {children}
    </AdminLocaleContext.Provider>
  );
}

export function useAdminLocale(): AdminLocaleContextValue {
  const ctx = useContext(AdminLocaleContext);
  if (!ctx) {
    return {
      locale: "en",
      setLocale: () => {},
      t: getAdminDictionary("en"),
    };
  }
  return ctx;
}
