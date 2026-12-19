"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter, usePathname } from "next/navigation";
import {
  LayoutDashboard,
  FileText,
  FilePlus2,
  Building2,
  BellRing,
  ClipboardList,
  Receipt,
  Wallet,
  ShieldCheck,
  LogOut,
  PanelLeftClose,
  PanelLeftOpen,
  Menu,
  X,
  Search,
} from "lucide-react";
import { appShellStyles as s } from "@/assets/dummyStyles";
import { useAuth } from "@/context/AuthContext";
import Boop from "@/components/fx/Boop";
import SoundToggle from "@/components/fx/SoundToggle";
import CommandPalette from "@/components/CommandPalette";
import { useStoredFlag } from "@/lib/storedFlag";
import { useModules } from "@/lib/modules";

const NAV = [
  { to: "/app/dashboard", label: "Dashboard", Icon: LayoutDashboard, boop: { rotate: -8 } },
  { to: "/app/invoices", label: "Invoices", Icon: FileText, boop: { y: -2 } },
  { to: "/app/get-paid", label: "Get paid", Icon: BellRing, boop: { rotate: -12 }, module: "getPaid" },
  { to: "/app/create-invoice", label: "New invoice", Icon: FilePlus2, boop: { rotate: 12 } },
  { to: "/app/quotes", label: "Quotations", Icon: ClipboardList, boop: { y: -2 }, module: "paperwork" },
  { to: "/app/rent-receipts", label: "Rent receipts", Icon: Receipt, boop: { rotate: -8 }, module: "paperwork" },
  { to: "/app/salary-slips", label: "Salary slips", Icon: Wallet, boop: { rotate: 8 }, module: "paperwork" },
  { to: "/app/business", label: "Business profile", Icon: Building2, boop: { y: -2 } },
  { to: "/app/admin", label: "Admin", Icon: ShieldCheck, boop: { y: -2 }, admin: true },
];

// Links of switched-off modules (and Admin, for non-admins) are left out.
function useNav() {
  const { modules } = useModules();
  const { user } = useAuth();
  return NAV.filter((item) => {
    if (item.admin) return Boolean(user?.isAdmin);
    if (item.module) return Boolean(modules?.[item.module]);
    return true;
  });
}

function isLinkActive(pathname, to) {
  if (to === "/app/create-invoice") return pathname === to || pathname === "/app/invoices/new";
  if (to === "/app/invoices") return pathname === to || (pathname.startsWith("/app/invoices/") && pathname !== "/app/invoices/new");
  return pathname === to || pathname.startsWith(`${to}/`);
}

function NavLinks({ pathname, compact = false, onNavigate }) {
  const nav = useNav();
  return (
    <nav className="flex flex-col gap-1" aria-label="Main">
      {nav.map(({ to, label, Icon, boop }) => {
        const active = isLinkActive(pathname, to);
        return (
          <Link
            key={to}
            href={to}
            onClick={onNavigate}
            aria-current={active ? "page" : undefined}
            title={compact ? label : undefined}
            className={`${s.navLink} ${compact ? s.navLinkCompact : ""} ${active ? s.navLinkActive : s.navLinkInactive}`}
          >
            <Boop {...boop}>
              <Icon className={`w-5 h-5 ${active ? "text-ultra" : ""}`} aria-hidden="true" />
            </Boop>
            {!compact && <span>{label}</span>}
            {compact && <span className="sr-only">{label}</span>}
          </Link>
        );
      })}
    </nav>
  );
}

const AppShell = ({ children }) => {
  const router = useRouter();
  const pathname = usePathname();
  const { signOut, user } = useAuth();

  const [mobileOpen, setMobileOpen] = useState(false);
  const [collapsed, setCollapsed] = useStoredFlag("sidebar_collapsed");
  const [paletteOpen, setPaletteOpen] = useState(false);
  const toggleSidebar = () => setCollapsed((c) => !c);

  // Lock body scroll and allow Esc to close while the mobile drawer is open
  useEffect(() => {
    document.body.style.overflow = mobileOpen ? "hidden" : "";
    const onKeyDown = (e) => {
      if (e.key === "Escape") setMobileOpen(false);
    };
    if (mobileOpen) window.addEventListener("keydown", onKeyDown);
    return () => {
      document.body.style.overflow = "";
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [mobileOpen]);

  // Close the drawer whenever the route changes (state adjusted during render,
  // see https://react.dev/learn/you-might-not-need-an-effect)
  const [drawerPathname, setDrawerPathname] = useState(pathname);
  if (pathname !== drawerPathname) {
    setDrawerPathname(pathname);
    setMobileOpen(false);
  }

  const logout = async () => {
    try {
      await signOut();
    } catch (error) {
      console.warn("Signout error:", error);
    }
    router.push("/");
  };

  const displayName = (() => {
    if (!user) return "User";
    const name = user.name || "";
    return name.trim() || (user.email || "").split?.("@")?.[0] || "User";
  })();

  const initials = (() => {
    const parts = displayName.split(" ").filter(Boolean);
    if (parts.length <= 1) return (parts[0] || "U").charAt(0).toUpperCase();
    return (parts[0].charAt(0) + parts[parts.length - 1].charAt(0)).toUpperCase();
  })();

  return (
    <div className={s.root}>
      {/* Desktop sidebar */}
      <aside className={`${s.sidebar} ${collapsed ? "w-[84px]" : "w-[248px]"}`}>
        <div className={`flex items-center ${collapsed ? "justify-center" : "justify-between"} gap-2 h-16`}>
          <Link href="/" className="flex items-center gap-2.5 min-w-0 rounded-lg">
            <img src="/logo.png" alt="" className="w-9 h-9 object-contain" />
            {!collapsed && <span className="font-display font-extrabold text-lg truncate">PromptToInvoice</span>}
            {collapsed && <span className="sr-only">PromptToInvoice home</span>}
          </Link>
        </div>
        <div className="mt-6 flex-1">
          <NavLinks pathname={pathname} compact={collapsed} />
        </div>
        <div className="flex flex-col gap-1 pt-4 border-t border-line">
          <button
            type="button"
            onClick={toggleSidebar}
            className={`${s.navLink} ${collapsed ? s.navLinkCompact : ""} ${s.navLinkInactive}`}
            aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
          >
            {collapsed ? <PanelLeftOpen className="w-5 h-5" aria-hidden="true" /> : <PanelLeftClose className="w-5 h-5" aria-hidden="true" />}
            {!collapsed && <span>Collapse</span>}
          </button>
          <button
            type="button"
            onClick={logout}
            className={`${s.navLink} ${collapsed ? s.navLinkCompact : ""} text-ink-soft hover:text-stamp-late-ink hover:bg-stamp-late-bg`}
            aria-label={collapsed ? "Log out" : undefined}
          >
            <LogOut className="w-5 h-5" aria-hidden="true" />
            {!collapsed && <span>Log out</span>}
          </button>
        </div>
      </aside>

      {/* Mobile drawer: only rendered while open */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden" role="dialog" aria-modal="true" aria-label="Navigation menu">
          <div className="absolute inset-0 bg-ink/40" onClick={() => setMobileOpen(false)} />
          <div className="pop-in absolute left-0 top-0 bottom-0 w-[280px] max-w-[85vw] bg-desk shadow-lift p-5 flex flex-col">
            <div className="flex items-center justify-between h-12">
              <Link href="/" className="flex items-center gap-2.5" onClick={() => setMobileOpen(false)}>
                <img src="/logo.png" alt="" className="w-9 h-9 object-contain" />
                <span className="font-display font-extrabold text-lg">PromptToInvoice</span>
              </Link>
              <button type="button" onClick={() => setMobileOpen(false)} className={s.iconButton} aria-label="Close menu">
                <X className="w-5 h-5" aria-hidden="true" />
              </button>
            </div>
            <div className="mt-6 flex-1">
              <NavLinks pathname={pathname} onNavigate={() => setMobileOpen(false)} />
            </div>
            <button
              type="button"
              onClick={() => {
                setMobileOpen(false);
                logout();
              }}
              className={`${s.navLink} text-ink-soft hover:text-stamp-late-ink hover:bg-stamp-late-bg`}
            >
              <LogOut className="w-5 h-5" aria-hidden="true" />
              <span>Log out</span>
            </button>
          </div>
        </div>
      )}

      {/* Main column */}
      <div className="flex-1 min-w-0 flex flex-col">
        <header className={s.header}>
          <div className="flex items-center gap-2 min-w-0 flex-1">
            <button type="button" onClick={() => setMobileOpen(true)} className={`${s.iconButton} lg:hidden`} aria-label="Open menu">
              <Menu className="w-5 h-5" aria-hidden="true" />
            </button>
            <button type="button" onClick={() => setPaletteOpen(true)} className={s.searchButton}>
              <Search className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span className="truncate">Search or jump to…</span>
              <kbd className={s.kbd}>Ctrl K</kbd>
            </button>
          </div>
          <div className="flex items-center gap-1.5 sm:gap-3">
            <SoundToggle />
            <Link href="/app/create-invoice" className={s.ctaButton}>
              <Boop rotate={90} scale={1.15}>
                <FilePlus2 className="w-[18px] h-[18px]" aria-hidden="true" />
              </Boop>
              <span className="hidden sm:inline">New invoice</span>
              <span className="sm:hidden">New</span>
            </Link>
            <div className="hidden md:flex items-center gap-3 pl-3 border-l border-line">
              <div className="text-right leading-tight min-w-0">
                <p className="m-0 font-bold text-sm truncate max-w-[160px]">{displayName}</p>
                <p className="m-0 text-xs text-ink-soft truncate max-w-[160px]">{user?.email}</p>
              </div>
              <div className="w-10 h-10 rounded-full bg-ink text-white flex items-center justify-center font-display font-bold text-sm" aria-hidden="true">
                {initials}
              </div>
            </div>
          </div>
        </header>

        <main className={s.main}>{children}</main>
      </div>

      <CommandPalette open={paletteOpen} onOpenChange={setPaletteOpen} />
    </div>
  );
};

export default AppShell;
