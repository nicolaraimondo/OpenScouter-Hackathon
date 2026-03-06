"use client";

import { useEffect, useRef, useCallback } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { cn } from "@/lib/utils";
import { X, LogOut } from "lucide-react";
import { testerNavItems, clientNavItems, adminItems } from "@/lib/nav-items";

interface MobileDrawerProps {
  userRole?: string;
  isOpen: boolean;
  onClose: () => void;
}

export function MobileDrawer({ userRole = "tester", isOpen, onClose }: MobileDrawerProps) {
  const pathname = usePathname();
  const router = useRouter();
  const drawerRef = useRef<HTMLDivElement>(null);
  const previousFocusRef = useRef<HTMLElement | null>(null);

  const isActive = (href: string) => pathname.startsWith(href);

  // Close drawer on route change
  useEffect(() => {
    onClose();
  }, [pathname, onClose]);

  // Prevent body scroll when open + manage focus
  useEffect(() => {
    if (isOpen) {
      document.body.style.overflow = "hidden";
      previousFocusRef.current = document.activeElement as HTMLElement;
      // Move focus to close button on next frame
      requestAnimationFrame(() => {
        const closeBtn = drawerRef.current?.querySelector<HTMLElement>('[aria-label="Close menu"]');
        closeBtn?.focus();
      });
    } else {
      document.body.style.overflow = "";
      previousFocusRef.current?.focus();
    }
    return () => {
      document.body.style.overflow = "";
    };
  }, [isOpen]);

  // Focus trap + Escape key handler
  const handleKeyDown = useCallback((e: React.KeyboardEvent) => {
    if (e.key === "Escape") {
      onClose();
      return;
    }
    if (e.key === "Tab" && drawerRef.current) {
      const focusables = Array.from(
        drawerRef.current.querySelectorAll<HTMLElement>(
          'a[href], button:not([disabled]), [tabindex]:not([tabindex="-1"])'
        )
      );
      if (focusables.length === 0) return;
      const first = focusables[0];
      const last = focusables[focusables.length - 1];
      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first.focus();
      }
    }
  }, [onClose]);

  async function handleLogout() {
    const supabase = createClient();
    await supabase.auth.signOut();
    router.push("/login");
    router.refresh();
    onClose();
  }

  if (!isOpen) return null;

  return (
    // eslint-disable-next-line jsx-a11y/no-noninteractive-element-interactions
    <div
      className="fixed inset-0 z-50 md:hidden"
      aria-modal="true"
      role="dialog"
      aria-label="Mobile navigation menu"
      onKeyDown={handleKeyDown}
    >
      {/* Backdrop */}
      <div
        className="fixed inset-0 bg-black/50 transition-opacity"
        onClick={onClose}
        aria-hidden="true"
      />

      {/* Drawer panel */}
      <div
        ref={drawerRef}
        className="fixed left-0 top-0 bottom-0 w-72 bg-sidebar flex flex-col overflow-y-auto animate-in slide-in-from-left duration-200"
      >
        {/* Header */}
        <div className="flex h-14 items-center justify-between border-b border-sidebar-border px-4">
          <Link href="/dashboard" className="flex items-center gap-2.5" onClick={onClose}>
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary text-primary-foreground font-semibold text-xs">
              OS
            </div>
            <span className="text-sm font-semibold tracking-wide text-white">
              OpenScouter
            </span>
          </Link>
          <button
            onClick={onClose}
            className="flex h-11 w-11 items-center justify-center rounded-lg text-sidebar-foreground hover:text-white transition-colors"
            aria-label="Close menu"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Navigation */}
        <nav className="flex-1 space-y-0.5 px-2 py-3" role="navigation" aria-label="Mobile navigation">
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
            >
              <item.icon className="h-5 w-5 shrink-0" />
              <span>{item.label}</span>
            </Link>
          ))}

          {userRole === "admin" && (
            <>
              <div className="my-3 border-t border-sidebar-border" />
              <p className="px-3 py-1 text-xs font-medium uppercase tracking-widest text-sidebar-foreground/60">
                Admin
              </p>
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
                >
                  <item.icon className="h-5 w-5 shrink-0" />
                  <span>{item.label}</span>
                </Link>
              ))}
            </>
          )}
        </nav>

        {/* Logout */}
        <button
          onClick={handleLogout}
          className="flex items-center gap-3 mx-2 mb-3 px-3 py-3 min-h-[44px] text-sm font-medium rounded-md text-sidebar-foreground hover:bg-white/8 hover:text-white transition-colors"
          aria-label="Sign out"
        >
          <LogOut className="h-5 w-5 shrink-0" />
          <span>Sign out</span>
        </button>
      </div>
    </div>
  );
}
