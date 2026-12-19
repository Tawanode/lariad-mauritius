"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  LayoutDashboard,
  Building2,
  BedDouble,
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
} from "lucide-react";
import type { LucideIcon } from "lucide-react";
import type { AdminModule, AdminSession } from "@/types/auth";
import { ROLE_LABELS, canAccessModule } from "@/lib/auth/roles";
import { signOutAdmin } from "@/app/(admin)/admin/actions";

interface NavItem {
  module: AdminModule;
  label: string;
  href?: string;
  icon: LucideIcon;
  phase?: string;
}

const NAV_ITEMS: NavItem[] = [
  { module: "dashboard", label: "Dashboard", href: "/admin", icon: LayoutDashboard },
  { module: "properties", label: "Properties", icon: Building2, phase: "Phase 3" },
  { module: "rooms", label: "Rooms & Units", icon: BedDouble, phase: "Phase 3" },
  { module: "reservations", label: "Reservations", icon: CalendarRange, phase: "Phase 5" },
  { module: "calendar", label: "Calendar", icon: CalendarDays, phase: "Phase 5" },
  { module: "pages", label: "Website Pages", icon: FileText, phase: "Phase 4" },
  { module: "media", label: "Media Library", icon: Images, phase: "Phase 3" },
  { module: "amenities", label: "Amenities", icon: Sparkles, phase: "Phase 3" },
  { module: "experiences", label: "Experiences", icon: Compass, phase: "Phase 3" },
  { module: "gallery", label: "Gallery", icon: GalleryHorizontal, phase: "Phase 3" },
  { module: "reviews", label: "Reviews", icon: Star, phase: "Phase 3" },
  { module: "faqs", label: "FAQs", icon: HelpCircle, phase: "Phase 3" },
  { module: "enquiries", label: "Enquiries", icon: MessageSquare, phase: "Phase 3" },
  { module: "seo", label: "SEO Manager", icon: Search, phase: "Phase 3" },
  { module: "integrations", label: "Integrations", icon: PlugZap, phase: "Phase 5" },
  { module: "users", label: "Users & Roles", icon: Users, phase: "Phase 3" },
  { module: "settings", label: "Settings", icon: Settings, phase: "Phase 3" },
  { module: "activity_logs", label: "Activity Logs", icon: ClipboardList, phase: "Phase 3" },
];

interface AdminShellProps {
  session: AdminSession;
  children: React.ReactNode;
}

export default function AdminShell({ session, children }: AdminShellProps) {
  const pathname = usePathname();
  const [drawerOpen, setDrawerOpen] = useState(false);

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

  const sidebarContent = (
    <div className="flex h-full flex-col bg-[#263E32] text-[#F8F5EE]">
      {/* Brand */}
      <div className="flex h-16 items-center justify-between px-5 border-b border-[#E6D4B7]/15 shrink-0">
        <Link
          href="/admin"
          onClick={() => setDrawerOpen(false)}
          className="inline-flex items-center gap-2.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E6D4B7] rounded"
        >
          <Palmtree className="w-5 h-5 text-[#E6D4B7] shrink-0" aria-hidden="true" />
          <span className="font-semibold text-sm tracking-[0.04em] text-[#F8F5EE]">
            L&apos;Escale Vanille
          </span>
        </Link>
        <button
          type="button"
          onClick={() => setDrawerOpen(false)}
          aria-label="Close navigation menu"
          className="lg:hidden p-1.5 text-[#F8F5EE]/80 hover:text-[#E6D4B7] rounded focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E6D4B7]"
        >
          <X className="w-5 h-5" aria-hidden="true" />
        </button>
      </div>

      {/* Navigation */}
      <nav
        aria-label="Admin navigation"
        className="flex-1 overflow-y-auto px-3 py-4 space-y-1"
      >
        {visibleItems.map((item) => {
          const Icon = item.icon;
          const isActive = item.href ? pathname === item.href : false;

          if (item.href) {
            return (
              <Link
                key={item.module}
                href={item.href}
                onClick={() => setDrawerOpen(false)}
                aria-current={isActive ? "page" : undefined}
                className={`flex items-center gap-3 rounded-[4px] px-3 py-2 text-[13px] font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E6D4B7] ${
                  isActive
                    ? "bg-[#E6D4B7] text-[#263E32]"
                    : "text-[#F8F5EE]/85 hover:bg-[#F8F5EE]/10 hover:text-[#F8F5EE]"
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span className="truncate">{item.label}</span>
              </Link>
            );
          }

          return (
            <div
              key={item.module}
              aria-disabled="true"
              className="flex items-center justify-between gap-2 rounded-[4px] px-3 py-2 text-[13px] text-[#F8F5EE]/45 select-none"
            >
              <span className="flex items-center gap-3 min-w-0">
                <Icon className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span className="truncate">{item.label}</span>
              </span>
              {item.phase && (
                <span className="text-[10px] uppercase tracking-[0.08em] text-[#E6D4B7]/55 shrink-0">
                  {item.phase}
                </span>
              )}
            </div>
          );
        })}
      </nav>

      {/* Footer link to public site */}
      <div className="p-3 border-t border-[#E6D4B7]/15 shrink-0">
        <Link
          href="/"
          target="_blank"
          rel="noopener noreferrer"
          className="flex items-center justify-between gap-2 rounded-[4px] px-3 py-2 text-xs font-medium text-[#E6D4B7] hover:bg-[#F8F5EE]/10 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E6D4B7]"
        >
          <span>View Public Website</span>
          <ExternalLink className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
        </Link>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen flex bg-[#F8F5EE] text-[#232923]">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:block lg:w-64 lg:shrink-0 lg:sticky lg:top-0 lg:h-screen">
        {sidebarContent}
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
          <aside className="relative z-10 h-full w-72 max-w-[85vw] shadow-xl">
            {sidebarContent}
          </aside>
        </div>
      )}

      {/* Main Column */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Top Header */}
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between gap-4 border-b border-[#E6D4B7]/80 bg-white px-4 sm:px-6">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setDrawerOpen(true)}
              aria-label="Open navigation menu"
              className="lg:hidden p-2 -ml-2 text-[#263E32] hover:bg-[#F8F5EE] rounded focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#263E32]"
            >
              <Menu className="w-5 h-5" aria-hidden="true" />
            </button>
            <span className="text-xs font-semibold uppercase tracking-[0.16em] text-[#263E32] truncate">
              Admin Portal
            </span>
          </div>

          <div className="flex items-center gap-3 sm:gap-4 shrink-0">
            <div className="hidden sm:block text-right leading-tight">
              <p className="text-xs font-semibold text-[#232923] truncate max-w-[180px]">
                {session.profile.fullName || session.email}
              </p>
              <p className="text-[11px] text-[#62685F]">{roleLabel}</p>
            </div>
            <form action={signOutAdmin}>
              <button
                type="submit"
                className="inline-flex items-center gap-1.5 rounded-[4px] border border-[#263E32]/30 hover:border-[#263E32] hover:bg-[#F8F5EE] px-3 py-1.5 text-xs font-medium text-[#263E32] transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#263E32]"
              >
                <LogOut className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Sign Out</span>
              </button>
            </form>
          </div>
        </header>

        {/* Page Content */}
        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-[1280px] w-full mx-auto">
          {children}
        </main>
      </div>
    </div>
  );
}
