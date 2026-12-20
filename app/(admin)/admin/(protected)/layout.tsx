import { cookies } from "next/headers";
import { requireAdminSession } from "@/lib/auth/session";
import { ADMIN_LOCALE_COOKIE, parseAdminLocale } from "@/lib/admin/i18n";
import { AdminLocaleProvider } from "@/components/admin/AdminLocaleProvider";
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

  return (
    <AdminLocaleProvider initialLocale={initialLocale}>
      <AdminShell session={session}>{children}</AdminShell>
    </AdminLocaleProvider>
  );
}
