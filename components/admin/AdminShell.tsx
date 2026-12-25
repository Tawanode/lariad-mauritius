"use client";

import { useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  LayoutDashboard,
  Building2,
  BedDouble,
  DoorOpen,
  CalendarRange,
  CalendarDays,
  FileText,
  Images,
  Sparkles,
  Compass,
  GalleryHorizontal,
  Star,
  HelpCircle,
  MessageSquare,
  Search,
  Menu as MenuIcon,
  Navigation,
  PlugZap,
  Users,
  Settings,
  ClipboardList,
  X,
  LogOut,
  ExternalLink,
  PanelLeftClose,
  PanelLeftOpen,
} from "lucide-react";
import { HibiscusLogo } from "@/components/global/HibiscusLogo";
import type { LucideIcon } from "lucide-react";
import type { AdminModule, AdminSession } from "@/types/auth";
import { canAccessModule } from "@/lib/auth/roles";
import { signOutAdmin } from "@/app/(admin)/admin/actions";
import { ToastProvider } from "@/components/admin/ui/ToastProvider";
import { useAdminLocale } from "@/components/admin/AdminLocaleProvider";
import { useAdminCurrency } from "@/components/admin/AdminCurrencyProvider";
import { buildPublicSiteUrl } from "@/lib/public-url";

interface NavItem {
  module: AdminModule;
  label: string;
  href?: string;
  icon: LucideIcon;
  group: "overview" | "property" | "website" | "operations" | "system";
  phase?: string;
}

const NAV_ITEMS: NavItem[] = [
  // 1. Overview
  { module: "dashboard", label: "Dashboard", href: "/admin", icon: LayoutDashboard, group: "overview" },

  // 2. Property Management
  { module: "properties", label: "Properties", href: "/admin/properties", icon: Building2, group: "property" },
  { module: "rooms", label: "Accommodation", href: "/admin/rooms", icon: BedDouble, group: "property" },
  { module: "units", label: "Bookable Units", href: "/admin/units", icon: DoorOpen, group: "property" },
  { module: "media", label: "Media Library", href: "/admin/media", icon: Images, group: "property" },

  // 3. Website Management
  { module: "amenities", label: "Amenities", href: "/admin/amenities", icon: Sparkles, group: "website" },
  { module: "experiences", label: "Experiences", href: "/admin/experiences", icon: Compass, group: "website" },
  { module: "gallery", label: "Gallery", href: "/admin/gallery", icon: GalleryHorizontal, group: "website" },
  { module: "reviews", label: "Reviews", href: "/admin/reviews", icon: Star, group: "website" },
  { module: "faqs", label: "FAQs", href: "/admin/faqs", icon: HelpCircle, group: "website" },
  { module: "seo", label: "SEO", href: "/admin/seo", icon: Search, group: "website" },
  { module: "navigation", label: "Navigation", href: "/admin/navigation", icon: Navigation, group: "website" },
  { module: "pages", label: "Website Pages", href: "/admin/pages", icon: FileText, group: "website" },

  // 4. Hospitality Operations
  { module: "enquiries", label: "Enquiries", href: "/admin/enquiries", icon: MessageSquare, group: "operations" },
  { module: "reservations", label: "Reservations", href: "/admin/reservations", icon: CalendarRange, group: "operations" },
  { module: "calendar", label: "Reservation Calendar", href: "/admin/calendar", icon: CalendarDays, group: "operations" },

  // 5. System Administration
  { module: "users", label: "Users & Permissions", href: "/admin/users", icon: Users, group: "system" },
  { module: "settings", label: "Settings", href: "/admin/settings", icon: Settings, group: "system" },
  { module: "activity_logs", label: "Activity Logs", href: "/admin/activity-logs", icon: ClipboardList, group: "system" },
  { module: "integrations", label: "Integrations", href: "/admin/integrations", icon: PlugZap, group: "system" },
];

const GROUP_LABELS: Record<NavItem["group"], string> = {
  overview: "Overview",
  property: "Property Management",
  website: "Website Management",
  operations: "Hospitality Operations",
  system: "System Administration",
};

const PREFETCH_MODULES = new Set<AdminModule>([
  "dashboard",
  "reservations",
  "calendar",
  "properties",
  "rooms",
  "pages",
]);

const SIDEBAR_STORAGE_KEY = "lv_admin_sidebar_collapsed";
const SIDEBAR_CHANGE_EVENT = "lv-admin-sidebar-change";

function subscribeSidebarCollapsed(callback: () => void) {
  window.addEventListener("storage", callback);
  window.addEventListener(SIDEBAR_CHANGE_EVENT, callback);
  return () => {
    window.removeEventListener("storage", callback);
    window.removeEventListener(SIDEBAR_CHANGE_EVENT, callback);
  };
}

function getSidebarCollapsedSnapshot(): boolean {
  try {
    return window.localStorage.getItem(SIDEBAR_STORAGE_KEY) === "1";
  } catch {
    return false;
  }
}

interface AdminShellProps {
  session: AdminSession;
  children: React.ReactNode;
}

export default function AdminShell({ session, children }: AdminShellProps) {
  const pathname = usePathname();
  const { locale, setLocale, t } = useAdminLocale();
  const { currency, setCurrency } = useAdminCurrency();
  const publicSiteUrl = buildPublicSiteUrl("/");
  const [drawerOpen, setDrawerOpen] = useState(false);
  const collapsed = useSyncExternalStore(
    subscribeSidebarCollapsed,
    getSidebarCollapsedSnapshot,
    () => false
  );
  const [pendingNav, setPendingNav] = useState<{
    target: string;
    fromPathname: string;
  } | null>(null);
  const closeDrawerBtnRef = useRef<HTMLButtonElement>(null);

  const toggleCollapsed = () => {
    const next = !collapsed;
    try {
      window.localStorage.setItem(SIDEBAR_STORAGE_KEY, next ? "1" : "0");
      window.dispatchEvent(new Event(SIDEBAR_CHANGE_EVENT));
    } catch {
      // Ignore storage write errors.
    }
  };

  const visibleItems = useMemo(
    () =>
      NAV_ITEMS.filter((item) =>
        canAccessModule(session.profile.role, item.module)
      ),
    [session.profile.role]
  );

  const groupedItems = useMemo(() => {
    const groups: NavItem["group"][] = [
      "overview",
      "property",
      "website",
      "operations",
      "system",
    ];
    return groups
      .map((group) => ({
        group,
        items: visibleItems.filter((item) => item.group === group),
      }))
      .filter((entry) => entry.items.length > 0);
  }, [visibleItems]);

  useEffect(() => {
    if (!drawerOpen) return;
    closeDrawerBtnRef.current?.focus();
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setDrawerOpen(false);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [drawerOpen]);

  const roleLabel = t.roles[session.profile.role];
  const pendingHref =
    pendingNav &&
    pendingNav.fromPathname === pathname &&
    pendingNav.target !== pathname
      ? pendingNav.target
      : null;
  const isNavigating = pendingHref !== null;

  const isRouteActive = (href: string) => {
    if (href === "/admin") return pathname === "/admin";
    return pathname === href || pathname.startsWith(`${href}/`);
  };

  const handleNavClick = (href: string) => {
    setDrawerOpen(false);
    if (href !== pathname) {
      setPendingNav({ target: href, fromPathname: pathname });
    }
  };

  const renderSidebar = (isCollapsed: boolean) => (
    <div className="flex h-full flex-col bg-[#263E32] text-[#F8F5EE]">
      <div
        className={`flex h-16 items-center border-b border-[#E6D4B7]/15 shrink-0 ${
          isCollapsed ? "justify-center px-2" : "justify-between px-5"
        }`}
      >
        <Link
          href="/admin"
          onClick={() => handleNavClick("/admin")}
          title="L'Escale Vanille Admin"
          className="inline-flex items-center gap-2.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E6D4B7] rounded min-w-0"
        >
          <HibiscusLogo variant="dark" className="w-6 h-6 shrink-0" aria-hidden="true" />
          {!isCollapsed && (
            <span className="font-semibold text-sm tracking-[0.03em] text-[#F8F5EE] truncate">
              L&apos;Escale Vanille
            </span>
          )}
        </Link>
        {!isCollapsed && (
          <button
            ref={closeDrawerBtnRef}
            type="button"
            onClick={() => setDrawerOpen(false)}
            aria-label={t.shell.closeMenu}
            className="lg:hidden p-1.5 text-[#F8F5EE]/80 hover:text-[#E6D4B7] rounded cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E6D4B7]"
          >
            <X className="w-5 h-5" aria-hidden="true" />
          </button>
        )}
      </div>

      <nav
        aria-label="Admin navigation"
        className="flex-1 overflow-y-auto px-2.5 py-4 space-y-4"
      >
        {groupedItems.map(({ group, items }) => (
            <div key={group} className="space-y-0.5">
              {!isCollapsed && (
                <p className="px-3 pb-1 text-[10px] font-semibold uppercase tracking-[0.14em] text-[#E6D4B7]/60">
                  {t.shell.groups[group] ?? GROUP_LABELS[group]}
                </p>
              )}
              {items.map((item) => {
                const Icon = item.icon;
                const active = item.href
                  ? pendingHref
                    ? pendingHref === item.href
                    : isRouteActive(item.href)
                  : false;
                const isPending = Boolean(item.href && pendingHref === item.href && pendingHref !== pathname);
                const itemLabel = t.nav[item.module] ?? item.label;

                if (item.href) {
                  return (
                    <Link
                      key={item.module}
                      href={item.href}
                      prefetch={PREFETCH_MODULES.has(item.module) ? undefined : false}
                      onClick={() => handleNavClick(item.href!)}
                      title={isCollapsed ? itemLabel : undefined}
                      aria-current={active ? "page" : undefined}
                      className={`flex items-center rounded-[4px] py-1.5 text-[13px] font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E6D4B7] ${
                        isCollapsed ? "justify-center px-2" : "gap-2.5 px-3"
                      } ${
                        active
                          ? "bg-[#E6D4B7] text-[#263E32]"
                          : "text-[#F8F5EE]/88 hover:bg-[#F8F5EE]/10 hover:text-[#F8F5EE]"
                      } ${isPending ? "opacity-90" : ""}`}
                    >
                      <Icon className="w-4 h-4 shrink-0" aria-hidden="true" />
                      {!isCollapsed && <span className="truncate">{itemLabel}</span>}
                    </Link>
                  );
                }

                return (
                  <div
                    key={item.module}
                    aria-disabled="true"
                    title={
                      isCollapsed
                        ? `${item.label} (${item.phase ?? "Upcoming"})`
                        : "Scheduled for a future phase"
                    }
                    className={`flex items-center rounded-[4px] py-1.5 text-[12px] text-[#F8F5EE]/42 select-none ${
                      isCollapsed ? "justify-center px-2" : "justify-between gap-2 px-3"
                    }`}
                  >
                    <span className="flex items-center gap-2.5 min-w-0">
                      <Icon className="w-4 h-4 shrink-0" aria-hidden="true" />
                      {!isCollapsed && <span className="truncate">{item.label}</span>}
                    </span>
                    {!isCollapsed && item.phase && (
                      <span className="text-[9px] uppercase tracking-[0.08em] text-[#E6D4B7]/45 shrink-0">
                        {item.phase}
                      </span>
                    )}
                  </div>
                );
              })}
            </div>
        ))}
      </nav>

      <div className="p-2.5 border-t border-[#E6D4B7]/15 space-y-1 shrink-0">
        <a
          href={publicSiteUrl}
          target="_blank"
          rel="noopener noreferrer"
          title={t.shell.viewPublicSite}
          className={`flex items-center rounded-[4px] py-2 text-xs font-medium text-[#E6D4B7] hover:bg-[#F8F5EE]/10 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E6D4B7] ${
            isCollapsed ? "justify-center px-2" : "justify-between gap-2 px-3"
          }`}
        >
          {!isCollapsed && <span>{t.shell.viewPublicSite}</span>}
          <ExternalLink className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
        </a>
        <button
          type="button"
          onClick={toggleCollapsed}
          aria-label={isCollapsed ? t.shell.expandSidebar : t.shell.collapseMenu}
          className={`hidden lg:flex w-full items-center rounded-[4px] py-1.5 text-xs text-[#F8F5EE]/65 hover:bg-[#F8F5EE]/10 hover:text-[#F8F5EE] transition-colors cursor-pointer ${
            isCollapsed ? "justify-center px-2" : "gap-2 px-3"
          }`}
        >
          {isCollapsed ? (
            <PanelLeftOpen className="w-4 h-4" aria-hidden="true" />
          ) : (
            <>
              <PanelLeftClose className="w-4 h-4" aria-hidden="true" />
              <span>{t.shell.collapseMenu}</span>
            </>
          )}
        </button>
      </div>
    </div>
  );

  const isEmbeddedPreviewFrame = /^\/admin\/pages\/[^/]+\/preview-frame\/?$/.test(
    pathname
  );
  const isFullScreenPageEditor = /^\/admin\/pages\/(?!new(?:\/|$))[^/]+\/?$/.test(
    pathname
  );

  if (isEmbeddedPreviewFrame) {
    return <>{children}</>;
  }

  if (isFullScreenPageEditor) {
    return (
      <ToastProvider>
        <div className="h-screen w-screen overflow-hidden flex flex-col bg-[#F8F5EE] text-[#232923]">
          {children}
        </div>
      </ToastProvider>
    );
  }

  return (
    <ToastProvider>
      <div className="min-h-screen flex bg-[#F8F5EE] text-[#232923]">
        <aside
          className={`hidden lg:block lg:shrink-0 lg:sticky lg:top-0 lg:h-screen transition-[width] duration-200 ${
            collapsed ? "lg:w-[72px]" : "lg:w-[260px]"
          }`}
        >
          {renderSidebar(collapsed)}
        </aside>

        {drawerOpen && (
          <div
            className="fixed inset-0 z-50 lg:hidden"
            role="dialog"
            aria-modal="true"
            aria-label="Admin navigation drawer"
          >
            <div
              className="fixed inset-0 bg-[#14231C]/60"
              onClick={() => setDrawerOpen(false)}
            />
            <aside className="relative z-10 h-full w-[264px] max-w-[85vw] shadow-xl">
              {renderSidebar(false)}
            </aside>
          </div>
        )}

        <div className="flex-1 min-w-0 flex flex-col">
          <header className="sticky top-0 z-30 flex h-14 sm:h-16 items-center justify-between gap-4 border-b border-[#E6D4B7]/80 bg-white px-4 sm:px-6">
            {isNavigating && (
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-x-0 bottom-0 h-[2px] overflow-hidden bg-[#E6D4B7]/50"
              >
                <div className="h-full w-1/3 bg-[#263E32] animate-pulse" />
              </div>
            )}
            <div className="flex items-center gap-3 min-w-0">
              <button
                type="button"
                onClick={() => setDrawerOpen(true)}
                aria-label={t.shell.openMenu}
                className="lg:hidden p-2 -ml-2 text-[#263E32] hover:bg-[#F8F5EE] rounded cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#263E32]"
              >
                <MenuIcon className="w-5 h-5" aria-hidden="true" />
              </button>
              <span className="text-xs font-semibold uppercase tracking-[0.16em] text-[#263E32] truncate">
                {t.shell.hospitalityAdmin}
              </span>
            </div>

            <div className="flex items-center gap-2 sm:gap-3 shrink-0">
              <div
                role="group"
                aria-label={t.shell.currency}
                className="inline-flex rounded-[4px] border border-[#263E32]/20 overflow-hidden text-[11px] font-semibold"
              >
                <button
                  type="button"
                  aria-pressed={currency === "XPF"}
                  onClick={() => setCurrency("XPF")}
                  className={`px-2 py-1 cursor-pointer transition-colors ${
                    currency === "XPF"
                      ? "bg-[#263E32] text-[#F8F5EE]"
                      : "bg-white text-[#263E32] hover:bg-[#F8F5EE]"
                  }`}
                >
                  XPF
                </button>
                <button
                  type="button"
                  aria-pressed={currency === "USD"}
                  onClick={() => setCurrency("USD")}
                  className={`px-2 py-1 cursor-pointer transition-colors ${
                    currency === "USD"
                      ? "bg-[#263E32] text-[#F8F5EE]"
                      : "bg-white text-[#263E32] hover:bg-[#F8F5EE]"
                  }`}
                >
                  USD
                </button>
              </div>
              <div
                role="group"
                aria-label={t.shell.language}
                className="inline-flex rounded-[4px] border border-[#263E32]/20 overflow-hidden text-[11px] font-semibold"
              >
                <button
                  type="button"
                  aria-pressed={locale === "en"}
                  onClick={() => setLocale("en")}
                  className={`px-2 py-1 cursor-pointer transition-colors ${
                    locale === "en"
                      ? "bg-[#263E32] text-[#F8F5EE]"
                      : "bg-white text-[#263E32] hover:bg-[#F8F5EE]"
                  }`}
                >
                  EN
                </button>
                <button
                  type="button"
                  aria-pressed={locale === "fr"}
                  onClick={() => setLocale("fr")}
                  className={`px-2 py-1 cursor-pointer transition-colors ${
                    locale === "fr"
                      ? "bg-[#263E32] text-[#F8F5EE]"
                      : "bg-white text-[#263E32] hover:bg-[#F8F5EE]"
                  }`}
                >
                  FR
                </button>
              </div>
              <div className="hidden sm:block text-right leading-tight">
                <p className="text-xs font-semibold text-[#232923] truncate max-w-[180px]">
                  {session.profile.fullName || session.email}
                </p>
                <p className="text-[11px] text-[#62685F]">{roleLabel}</p>
              </div>
              <form action={signOutAdmin}>
                <button
                  type="submit"
                  className="inline-flex items-center gap-1.5 rounded-[4px] border border-[#263E32]/25 hover:border-[#263E32] hover:bg-[#F8F5EE] px-2.5 sm:px-3 py-1.5 text-xs font-medium text-[#263E32] transition-colors cursor-pointer whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#263E32]"
                >
                  <LogOut className="w-3.5 h-3.5" aria-hidden="true" />
                  <span className="hidden sm:inline">{t.shell.signOut}</span>
                </button>
              </form>
            </div>
          </header>

          <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-[1360px] w-full mx-auto">
            {children}
          </main>
        </div>
      </div>
    </ToastProvider>
  );
}
