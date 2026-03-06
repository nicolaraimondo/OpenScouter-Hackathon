"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { cn } from "@/lib/utils";
import { OpenScouterIcon } from "@/components/marketing/logo";
import { ChevronLeft, ChevronRight, LogOut } from "lucide-react";
import { testerNavItems, clientNavItems, adminItems } from "@/lib/nav-items";

interface SidebarProps {
  userRole?: string;
  className?: string;
}

export function Sidebar({ userRole = "tester", className }: SidebarProps) {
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
        collapsed ? "w-16" : "w-60",
        className
      )}
    >
      {/* Logo */}
      <div className="flex h-14 items-center border-b border-sidebar-border px-4">
        <Link href="/dashboard" className="flex items-center gap-2.5" aria-label={collapsed ? "OpenScouter Dashboard" : undefined}>
          <OpenScouterIcon className="h-8 w-8" aria-hidden="true" />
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
              "flex items-center gap-3 px-3 py-3 min-h-[44px] text-sm font-medium rounded-md transition-colors",
              isActive(item.href)
                ? "bg-sidebar-accent/15 text-white"
                : "text-sidebar-foreground hover:bg-white/8 hover:text-white"
            )}
            aria-current={isActive(item.href) ? "page" : undefined}
            aria-label={collapsed ? item.label : undefined}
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
              <p className="px-3 py-1 text-xs font-medium uppercase tracking-widest text-sidebar-foreground/60">
                Admin
              </p>
            )}
            {adminItems.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                className={cn(
                  "flex items-center gap-3 px-3 py-3 min-h-[44px] text-sm font-medium rounded-md transition-colors",
                  isActive(item.href)
                    ? "bg-sidebar-accent/15 text-white"
                    : "text-sidebar-foreground hover:bg-white/8 hover:text-white"
                )}
                aria-current={isActive(item.href) ? "page" : undefined}
                aria-label={collapsed ? item.label : undefined}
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
        className="flex items-center gap-3 mx-2 mb-1 px-3 py-3 min-h-[44px] text-sm font-medium rounded-md text-sidebar-foreground hover:bg-white/8 hover:text-white transition-colors"
        aria-label="Sign out"
      >
        <LogOut className="h-4 w-4 shrink-0" />
        {!collapsed && <span>Sign out</span>}
      </button>

      {/* Collapse toggle */}
      <button
        onClick={() => setCollapsed(!collapsed)}
        className="flex h-11 items-center justify-center border-t border-sidebar-border text-sidebar-foreground/60 hover:text-white transition-colors"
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
