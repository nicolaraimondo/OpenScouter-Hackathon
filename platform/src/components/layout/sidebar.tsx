"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { cn } from "@/lib/utils";
import {
  LayoutDashboard,
  Briefcase,
  Video,
  FileText,
  Settings,
  Shield,
  Users,
  CreditCard,
  ChevronLeft,
  ChevronRight,
  LogOut,
  FlaskConical,
  Wallet,
} from "lucide-react";

interface NavItem {
  label: string;
  href: string;
  icon: React.ComponentType<{ className?: string }>;
  roles?: string[];
}

const testerNavItems: NavItem[] = [
  { label: "Dashboard", href: "/dashboard", icon: LayoutDashboard },
  { label: "Jobs", href: "/jobs", icon: Briefcase },
  { label: "Sessions", href: "/sessions", icon: Video },
  { label: "Reports", href: "/reports", icon: FileText },
  { label: "Earnings", href: "/earnings", icon: Wallet },
  { label: "Settings", href: "/settings", icon: Settings },
];

const clientNavItems: NavItem[] = [
  { label: "Dashboard", href: "/dashboard", icon: LayoutDashboard },
  { label: "Tests", href: "/tests", icon: FlaskConical },
  { label: "Reports", href: "/reports", icon: FileText },
  { label: "Team", href: "/settings/team", icon: Users },
  { label: "Billing", href: "/settings/billing", icon: CreditCard },
  { label: "Settings", href: "/settings", icon: Settings },
];

const adminItems: NavItem[] = [
  { label: "Users", href: "/admin/users", icon: Users, roles: ["admin"] },
  { label: "Manage Jobs", href: "/admin/jobs", icon: Shield, roles: ["admin"] },
  { label: "Payouts", href: "/admin/payouts", icon: CreditCard, roles: ["admin"] },
];

interface SidebarProps {
  userRole?: string;
}

export function Sidebar({ userRole = "tester" }: SidebarProps) {
  const pathname = usePathname();
  const router = useRouter();
  const [collapsed, setCollapsed] = useState(false);

  const isActive = (href: string) => pathname.startsWith(href);

  async function handleLogout() {
    const supabase = createClient();
    await supabase.auth.signOut();
    router.push("/login");
    router.refresh();
  }

  return (
    <aside
      className={cn(
        "flex h-screen flex-col border-r border-sidebar-border bg-sidebar transition-all duration-200 sidebar-scroll",
        collapsed ? "w-16" : "w-60"
      )}
    >
      {/* Logo */}
      <div className="flex h-14 items-center border-b border-sidebar-border px-4">
        <Link href="/dashboard" className="flex items-center gap-2.5">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary text-primary-foreground font-semibold text-xs">
            OS
          </div>
          {!collapsed && (
            <span className="text-sm font-semibold tracking-wide text-white">
              OpenScouter
            </span>
          )}
        </Link>
      </div>

      {/* Navigation */}
      <nav className="flex-1 space-y-0.5 px-2 py-3" role="navigation" aria-label="Main navigation">
        {(userRole === "client" ? clientNavItems : testerNavItems).map((item) => (
          <Link
            key={item.href}
            href={item.href}
            className={cn(
              "flex items-center gap-3 px-3 py-2.5 text-sm font-medium rounded-md transition-colors",
              isActive(item.href)
                ? "bg-sidebar-accent/15 text-white"
                : "text-sidebar-foreground hover:bg-white/8 hover:text-white"
            )}
            aria-current={isActive(item.href) ? "page" : undefined}
          >
            <item.icon className="h-4 w-4 shrink-0" />
            {!collapsed && <span>{item.label}</span>}
          </Link>
        ))}

        {/* Admin section */}
        {userRole === "admin" && (
          <>
            <div className="my-3 border-t border-sidebar-border" />
            {!collapsed && (
              <p className="px-3 py-1 text-[10px] font-medium uppercase tracking-widest text-sidebar-foreground/60">
                Admin
              </p>
            )}
            {adminItems.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                className={cn(
                  "flex items-center gap-3 px-3 py-2.5 text-sm font-medium rounded-md transition-colors",
                  isActive(item.href)
                    ? "bg-sidebar-accent/15 text-white"
                    : "text-sidebar-foreground hover:bg-white/8 hover:text-white"
                )}
                aria-current={isActive(item.href) ? "page" : undefined}
              >
                <item.icon className="h-4 w-4 shrink-0" />
                {!collapsed && <span>{item.label}</span>}
              </Link>
            ))}
          </>
        )}
      </nav>

      {/* Logout */}
      <button
        onClick={handleLogout}
        className="flex items-center gap-3 mx-2 mb-1 px-3 py-2.5 text-sm font-medium rounded-md text-sidebar-foreground hover:bg-white/8 hover:text-white transition-colors"
        aria-label="Sign out"
      >
        <LogOut className="h-4 w-4 shrink-0" />
        {!collapsed && <span>Sign out</span>}
      </button>

      {/* Collapse toggle */}
      <button
        onClick={() => setCollapsed(!collapsed)}
        className="flex h-10 items-center justify-center border-t border-sidebar-border text-sidebar-foreground/60 hover:text-white transition-colors"
        aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
      >
        {collapsed ? (
          <ChevronRight className="h-4 w-4" />
        ) : (
          <ChevronLeft className="h-4 w-4" />
        )}
      </button>
    </aside>
  );
}
