"use client";

import { useEffect, useState } from "react";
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
  PlugZap,
  Users,
  Settings,
  ClipboardList,
  Menu,
  X,
  LogOut,
  Palmtree,
  ExternalLink,
  PanelLeftClose,
  PanelLeftOpen,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";
import type { AdminModule, AdminSession } from "@/types/auth";
import { ROLE_LABELS, canAccessModule } from "@/lib/auth/roles";
import { signOutAdmin } from "@/app/(admin)/admin/actions";
import { ToastProvider } from "@/components/admin/ui/ToastProvider";

interface NavItem {
  module: AdminModule;
  label: string;
  href?: string;
  icon: LucideIcon;
  group: "core" | "cms" | "ops" | "system";
  phase?: string;
}

const NAV_ITEMS: NavItem[] = [
  { module: "dashboard", label: "Dashboard", href: "/admin", icon: LayoutDashboard, group: "core" },
  { module: "properties", label: "Properties", href: "/admin/properties", icon: Building2, group: "core" },
  { module: "rooms", label: "Accommodation", href: "/admin/rooms", icon: BedDouble, group: "core" },
  { module: "units", label: "Bookable Units", href: "/admin/units", icon: DoorOpen, group: "core" },
  { module: "media", label: "Media Library", href: "/admin/media", icon: Images, group: "core" },

  { module: "pages", label: "Website Pages", icon: FileText, group: "cms", phase: "Phase 4" },
  { module: "amenities", label: "Amenities", icon: Sparkles, group: "cms", phase: "3B" },
  { module: "experiences", label: "Experiences", icon: Compass, group: "cms", phase: "3B" },
  { module: "gallery", label: "Gallery", icon: GalleryHorizontal, group: "cms", phase: "3B" },
  { module: "reviews", label: "Reviews", icon: Star, group: "cms", phase: "3B" },
  { module: "faqs", label: "FAQs", icon: HelpCircle, group: "cms", phase: "3B" },
  { module: "seo", label: "SEO", icon: Search, group: "cms", phase: "3B" },

  { module: "enquiries", label: "Enquiries", icon: MessageSquare, group: "ops", phase: "3B" },
  { module: "reservations", label: "Reservations", icon: CalendarRange, group: "ops", phase: "Phase 5" },
  { module: "calendar", label: "Reservation Calendar", icon: CalendarDays, group: "ops", phase: "Phase 5" },

  { module: "integrations", label: "Integrations", icon: PlugZap, group: "system", phase: "Phase 5" },
  { module: "users", label: "Users & Permissions", icon: Users, group: "system", phase: "3B" },
  { module: "settings", label: "Settings", icon: Settings, group: "system", phase: "3B" },
  { module: "activity_logs", label: "Activity Logs", icon: ClipboardList, group: "system", phase: "3B" },
];

const GROUP_LABELS: Record<NavItem["group"], string> = {
  core: "Core Management",
  cms: "Content (Upcoming)",
  ops: "Operations (Upcoming)",
  system: "System (Upcoming)",
};

interface AdminShellProps {
  session: AdminSession;
  children: React.ReactNode;
}

export default function AdminShell({ session, children }: AdminShellProps) {
  const pathname = usePathname();
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [collapsed, setCollapsed] = useState(false);

  const visibleItems = NAV_ITEMS.filter((item) =>
    canAccessModule(session.profile.role, item.module)
  );

  useEffect(() => {
    if (!drawerOpen) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setDrawerOpen(false);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [drawerOpen]);

  const roleLabel = ROLE_LABELS[session.profile.role];
  const groups: NavItem["group"][] = ["core", "cms", "ops", "system"];

  const isRouteActive = (href: string) => {
    if (href === "/admin") return pathname === "/admin";
    return pathname === href || pathname.startsWith(`${href}/`);
  };

  const renderSidebar = (isCollapsed: boolean) => (
    <div className="flex h-full flex-col bg-[#263E32] text-[#F8F5EE]">
      {/* Brand */}
      <div
        className={`flex h-16 items-center border-b border-[#E6D4B7]/15 shrink-0 ${
          isCollapsed ? "justify-center px-2" : "justify-between px-5"
        }`}
      >
        <Link
          href="/admin"
          onClick={() => setDrawerOpen(false)}
          title="L'Escale Vanille Admin"
          className="inline-flex items-center gap-2.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E6D4B7] rounded min-w-0"
        >
          <Palmtree className="w-5 h-5 text-[#E6D4B7] shrink-0" aria-hidden="true" />
          {!isCollapsed && (
            <span className="font-semibold text-sm tracking-[0.03em] text-[#F8F5EE] truncate">
              L&apos;Escale Vanille
            </span>
          )}
        </Link>
        {!isCollapsed && (
          <button
            type="button"
            onClick={() => setDrawerOpen(false)}
            aria-label="Close navigation menu"
            className="lg:hidden p-1.5 text-[#F8F5EE]/80 hover:text-[#E6D4B7] rounded cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E6D4B7]"
          >
            <X className="w-5 h-5" aria-hidden="true" />
          </button>
        )}
      </div>

      {/* Navigation */}
      <nav
        aria-label="Admin navigation"
        className="flex-1 overflow-y-auto px-2.5 py-4 space-y-5"
      >
        {groups.map((group) => {
          const items = visibleItems.filter((item) => item.group === group);
          if (items.length === 0) return null;
          return (
            <div key={group} className="space-y-1">
              {!isCollapsed && (
                <p className="px-3 pb-1 text-[10px] font-semibold uppercase tracking-[0.14em] text-[#E6D4B7]/60">
                  {GROUP_LABELS[group]}
                </p>
              )}
              {items.map((item) => {
                const Icon = item.icon;
                const active = item.href ? isRouteActive(item.href) : false;

                if (item.href) {
                  return (
                    <Link
                      key={item.module}
                      href={item.href}
                      onClick={() => setDrawerOpen(false)}
                      title={isCollapsed ? item.label : undefined}
                      aria-current={active ? "page" : undefined}
                      className={`flex items-center rounded-[4px] py-2 text-[13px] font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E6D4B7] ${
                        isCollapsed ? "justify-center px-2" : "gap-3 px-3"
                      } ${
                        active
                          ? "bg-[#E6D4B7] text-[#263E32]"
                          : "text-[#F8F5EE]/88 hover:bg-[#F8F5EE]/10 hover:text-[#F8F5EE]"
                      }`}
                    >
                      <Icon className="w-4 h-4 shrink-0" aria-hidden="true" />
                      {!isCollapsed && <span className="truncate">{item.label}</span>}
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
                    <span className="flex items-center gap-3 min-w-0">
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
          );
        })}
      </nav>

      {/* Footer link & collapse button */}
      <div className="p-2.5 border-t border-[#E6D4B7]/15 space-y-1 shrink-0">
        <Link
          href="/"
          target="_blank"
          rel="noopener noreferrer"
          title="View Public Website"
          className={`flex items-center rounded-[4px] py-2 text-xs font-medium text-[#E6D4B7] hover:bg-[#F8F5EE]/10 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E6D4B7] ${
            isCollapsed ? "justify-center px-2" : "justify-between gap-2 px-3"
          }`}
        >
          {!isCollapsed && <span>View Public Website</span>}
          <ExternalLink className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
        </Link>
        <button
          type="button"
          onClick={() => setCollapsed((c) => !c)}
          aria-label={isCollapsed ? "Expand sidebar" : "Collapse sidebar"}
          className={`hidden lg:flex w-full items-center rounded-[4px] py-1.5 text-xs text-[#F8F5EE]/65 hover:bg-[#F8F5EE]/10 hover:text-[#F8F5EE] transition-colors cursor-pointer ${
            isCollapsed ? "justify-center px-2" : "gap-2 px-3"
          }`}
        >
          {isCollapsed ? (
            <PanelLeftOpen className="w-4 h-4" aria-hidden="true" />
          ) : (
            <>
              <PanelLeftClose className="w-4 h-4" aria-hidden="true" />
              <span>Collapse menu</span>
            </>
          )}
        </button>
      </div>
    </div>
  );

  return (
    <ToastProvider>
      <div className="min-h-screen flex bg-[#F8F5EE] text-[#232923]">
        {/* Desktop Sidebar */}
        <aside
          className={`hidden lg:block lg:shrink-0 lg:sticky lg:top-0 lg:h-screen transition-[width] duration-200 ${
            collapsed ? "lg:w-[72px]" : "lg:w-[260px]"
          }`}
        >
          {renderSidebar(collapsed)}
        </aside>

        {/* Mobile Navigation Drawer */}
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

        {/* Main Column */}
        <div className="flex-1 min-w-0 flex flex-col">
          {/* Compact Top Header */}
          <header className="sticky top-0 z-30 flex h-14 sm:h-16 items-center justify-between gap-4 border-b border-[#E6D4B7]/80 bg-white px-4 sm:px-6">
            <div className="flex items-center gap-3 min-w-0">
              <button
                type="button"
                onClick={() => setDrawerOpen(true)}
                aria-label="Open navigation menu"
                className="lg:hidden p-2 -ml-2 text-[#263E32] hover:bg-[#F8F5EE] rounded cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#263E32]"
              >
                <Menu className="w-5 h-5" aria-hidden="true" />
              </button>
              <span className="text-xs font-semibold uppercase tracking-[0.16em] text-[#263E32] truncate">
                Hospitality Admin
              </span>
            </div>

            <div className="flex items-center gap-3 shrink-0">
              <div className="hidden sm:block text-right leading-tight">
                <p className="text-xs font-semibold text-[#232923] truncate max-w-[180px]">
                  {session.profile.fullName || session.email}
                </p>
                <p className="text-[11px] text-[#62685F]">{roleLabel}</p>
              </div>
              <form action={signOutAdmin}>
                <button
                  type="submit"
                  className="inline-flex items-center gap-1.5 rounded-[4px] border border-[#263E32]/25 hover:border-[#263E32] hover:bg-[#F8F5EE] px-3 py-1.5 text-xs font-medium text-[#263E32] transition-colors cursor-pointer whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#263E32]"
                >
                  <LogOut className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Sign Out</span>
                </button>
              </form>
            </div>
          </header>

          {/* Page Content */}
          <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-[1360px] w-full mx-auto">
            {children}
          </main>
        </div>
      </div>
    </ToastProvider>
  );
}
