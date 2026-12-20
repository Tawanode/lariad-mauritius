import { cookies } from "next/headers";
import { requireAdminSession } from "@/lib/auth/session";
import { ADMIN_LOCALE_COOKIE, parseAdminLocale } from "@/lib/admin/i18n";
import { ADMIN_CURRENCY_COOKIE, parseAdminCurrency } from "@/lib/admin/currency";
import { AdminLocaleProvider } from "@/components/admin/AdminLocaleProvider";
import { AdminCurrencyProvider } from "@/components/admin/AdminCurrencyProvider";
import AdminShell from "@/components/admin/AdminShell";

export default async function ProtectedAdminLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const [session, cookieStore] = await Promise.all([
    requireAdminSession(),
    cookies(),
  ]);
  const initialLocale = parseAdminLocale(cookieStore.get(ADMIN_LOCALE_COOKIE)?.value);
  const initialCurrency = parseAdminCurrency(
    cookieStore.get(ADMIN_CURRENCY_COOKIE)?.value
  );

  return (
    <AdminLocaleProvider initialLocale={initialLocale}>
      <AdminCurrencyProvider initialCurrency={initialCurrency}>
        <AdminShell session={session}>{children}</AdminShell>
      </AdminCurrencyProvider>
    </AdminLocaleProvider>
  );
}
