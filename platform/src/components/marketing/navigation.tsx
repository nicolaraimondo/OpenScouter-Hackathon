"use client";

import { useState, useEffect, useRef, useCallback } from "react";
import Link from "next/link";
import { OpenScouterIcon } from "./logo";
import {
  MonitorSmartphone,
  ScanFace,
  MousePointerClick,
  FileBarChart,
  Chrome,
  ShieldCheck,
  TrendingUp,
  Rocket,
  Heart,
  Scale,
  ShoppingCart,
  Landmark,
  Shield,
  Cpu,
  Stethoscope,
  Building2,
  Menu,
  X,
  ChevronDown,
} from "lucide-react";

/* ─── Navigation Data ─── */

interface NavItem {
  label: string;
  href: string;
  icon: React.ElementType;
  description: string;
}

interface NavGroup {
  label: string;
  href?: string;
  items?: NavItem[];
}

const navGroups: NavGroup[] = [
  {
    label: "Platform",
    items: [
      { label: "User Testing Tool", href: "/platform/user-testing", icon: MonitorSmartphone, description: "Real neurodivergent testers evaluate your site" },
      { label: "Emotion Detection", href: "/platform/facial-analysis", icon: ScanFace, description: "See frustration, confusion, and delight in real time" },
      { label: "Cursor & Behaviour Tracking", href: "/platform/behaviour-tracking", icon: MousePointerClick, description: "Mouse movements, scroll patterns, rage clicks" },
      { label: "Smart Accessibility Reports", href: "/platform/ai-reports", icon: FileBarChart, description: "WCAG-mapped reports with fix recommendations" },
      { label: "Latch Chrome Extension", href: "/platform/neuro-assist", icon: Chrome, description: "Free browser extension for live session capture" },
    ],
  },
  {
    label: "Use Cases",
    items: [
      { label: "WCAG Compliance Audits", href: "/use-cases/wcag-compliance", icon: ShieldCheck, description: "Go beyond automated scanners" },
      { label: "Conversion Rate Optimisation", href: "/use-cases/cro", icon: TrendingUp, description: "Fix friction that kills conversions" },
      { label: "Pre-Launch QA Testing", href: "/use-cases/pre-launch-qa", icon: Rocket, description: "Catch issues before they go live" },
      { label: "Inclusive Design Validation", href: "/use-cases/inclusive-design", icon: Heart, description: "Validate with real diverse users" },
      { label: "European Accessibility Act Readiness", href: "/use-cases/eaa-readiness", icon: Scale, description: "Prepare for EAA enforcement" },
    ],
  },
  {
    label: "Industries",
    items: [
      { label: "E-Commerce", href: "/industries/ecommerce", icon: ShoppingCart, description: "Accessible checkout and product flows" },
      { label: "Financial Services", href: "/industries/financial-services", icon: Landmark, description: "Compliant banking and finance portals" },
      { label: "Insurance", href: "/industries/insurance", icon: Shield, description: "Simplified claims and policy flows" },
      { label: "SaaS & Technology", href: "/industries/saas", icon: Cpu, description: "Accessible product experiences at scale" },
      { label: "Healthcare", href: "/industries/healthcare", icon: Stethoscope, description: "Patient portals that reduce stress" },
      { label: "Government & Public Sector", href: "/industries/government", icon: Building2, description: "Services that work for every citizen" },
    ],
  },
  { label: "Compare us", href: "/compare" },
  { label: "Research", href: "/research" },
  { label: "For Testers", href: "/for-testers" },
];

/* ─── Component ─── */

export function Navigation() {
  const [scrolled, setScrolled] = useState(false);
  const [openDropdown, setOpenDropdown] = useState<string | null>(null);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [mobileExpanded, setMobileExpanded] = useState<string | null>(null);
  const navRef = useRef<HTMLElement>(null);
  const timeoutRef = useRef<NodeJS.Timeout | null>(null);

  // Scroll listener for sticky nav
  useEffect(() => {
    const handleScroll = () => setScrolled(window.scrollY > 20);
    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  // Close dropdown on outside click
  useEffect(() => {
    const handleClick = (e: MouseEvent) => {
      if (navRef.current && !navRef.current.contains(e.target as Node)) {
        setOpenDropdown(null);
      }
    };
    document.addEventListener("click", handleClick);
    return () => document.removeEventListener("click", handleClick);
  }, []);

  const mobileMenuRef = useRef<HTMLDivElement>(null);
  const mobileMenuTriggerRef = useRef<HTMLButtonElement>(null);

  // Lock body scroll when mobile menu is open + manage focus
  useEffect(() => {
    document.body.style.overflow = mobileOpen ? "hidden" : "";
    if (mobileOpen) {
      requestAnimationFrame(() => {
        const mobileMenu = mobileMenuRef.current;
        const firstFocusable = mobileMenu?.querySelector<HTMLElement>(
          'a, button, [tabindex]:not([tabindex="-1"])'
        );
        firstFocusable?.focus();
      });
    } else {
      mobileMenuTriggerRef.current?.focus();
    }
    return () => { document.body.style.overflow = ""; };
  }, [mobileOpen]);

  // Focus trap + Escape for mobile menu
  const handleMobileMenuKeyDown = useCallback((e: React.KeyboardEvent) => {
    if (e.key === "Escape") {
      setMobileOpen(false);
      return;
    }
    if (e.key === "Tab" && mobileMenuRef.current) {
      const focusables = Array.from(
        mobileMenuRef.current.querySelectorAll<HTMLElement>(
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
  }, []);

  const handleMouseEnter = useCallback((label: string) => {
    if (timeoutRef.current) clearTimeout(timeoutRef.current);
    setOpenDropdown(label);
  }, []);

  const handleMouseLeave = useCallback(() => {
    timeoutRef.current = setTimeout(() => setOpenDropdown(null), 150);
  }, []);

  // Keyboard navigation within dropdowns
  const handleKeyDown = useCallback((e: React.KeyboardEvent, group: NavGroup) => {
    if (e.key === "Escape") {
      setOpenDropdown(null);
      (e.currentTarget as HTMLElement).focus();
    }
    if (e.key === "Enter" || e.key === " ") {
      if (group.items) {
        e.preventDefault();
        setOpenDropdown(openDropdown === group.label ? null : group.label);
      }
    }
    if (e.key === "ArrowDown" && group.items && openDropdown === group.label) {
      e.preventDefault();
      const panel = (e.currentTarget as HTMLElement).parentElement?.querySelector("[role='menu']");
      const firstItem = panel?.querySelector("a") as HTMLElement | null;
      firstItem?.focus();
    }
  }, [openDropdown]);

  const handleDropdownItemKeyDown = useCallback((e: React.KeyboardEvent) => {
    const items = Array.from(
      (e.currentTarget as HTMLElement).closest("[role='menu']")?.querySelectorAll("a") || []
    ) as HTMLElement[];
    const idx = items.indexOf(e.currentTarget as HTMLElement);

    if (e.key === "ArrowDown") {
      e.preventDefault();
      items[(idx + 1) % items.length]?.focus();
    }
    if (e.key === "ArrowUp") {
      e.preventDefault();
      items[(idx - 1 + items.length) % items.length]?.focus();
    }
    if (e.key === "Escape") {
      setOpenDropdown(null);
      // Return focus to the trigger button
      const trigger = (e.currentTarget as HTMLElement).closest("[data-nav-group]")?.querySelector("button");
      trigger?.focus();
    }
  }, []);

  return (
    <nav
      ref={navRef}
      className={`fixed top-0 left-0 right-0 z-50 transition-all duration-200 ${
        scrolled
          ? "bg-deep-navy/95 backdrop-blur-md py-3"
          : "bg-deep-navy py-5"
      }`}
      aria-label="Main navigation"
    >
      <div className="max-w-content mx-auto px-6 md:px-8 flex items-center justify-between">
        {/* Logo */}
        <Link
          href="/"
          className="flex items-center gap-2.5 shrink-0"
          aria-label="OpenScouter home"
        >
          <OpenScouterIcon className="h-8 w-8" color="#ffffff" />
          <span className="text-sm font-semibold tracking-wide text-white font-heading">
            Open<span className="font-bold">Scouter</span>
          </span>
        </Link>

        {/* Desktop Menu Items */}
        <div className="hidden lg:flex items-center gap-1">
          {navGroups.map((group) => (
            <div
              key={group.label}
              className="relative"
              data-nav-group={group.label}
              onMouseEnter={() => group.items ? handleMouseEnter(group.label) : undefined}
              onMouseLeave={() => group.items ? handleMouseLeave() : undefined}
            >
              {group.items ? (
                <>
                  <button
                    className="flex items-center gap-1 px-3 py-2 text-sm text-white/80 hover:text-white rounded-md transition-colors"
                    onClick={() => setOpenDropdown(openDropdown === group.label ? null : group.label)}
                    onKeyDown={(e) => handleKeyDown(e, group)}
                    aria-expanded={openDropdown === group.label}
                    aria-haspopup="menu"
                  >
                    {group.label}
                    <ChevronDown
                      className={`h-3.5 w-3.5 transition-transform duration-200 ${
                        openDropdown === group.label ? "rotate-180" : ""
                      }`}
                    />
                  </button>

                  {/* Mega-menu dropdown */}
                  {openDropdown === group.label && (
                    <div
                      className="absolute top-full left-1/2 -translate-x-1/2 pt-2"
                      onMouseEnter={() => { if (timeoutRef.current) clearTimeout(timeoutRef.current); }}
                      onMouseLeave={handleMouseLeave}
                    >
                      <div
                        role="menu"
                        className="bg-off-white rounded-xl shadow-lg border border-light-grey p-4 min-w-[340px] animate-slide-down"
                      >
                        <div className="grid gap-1">
                          {group.items.map((item) => (
                            <Link
                              key={item.href}
                              href={item.href}
                              role="menuitem"
                              tabIndex={0}
                              onKeyDown={handleDropdownItemKeyDown}
                              onClick={() => setOpenDropdown(null)}
                              className="flex items-start gap-3 px-3 py-2.5 rounded-lg hover:bg-teal-light transition-colors group"
                            >
                              <item.icon className="h-5 w-5 text-teal mt-0.5 shrink-0" />
                              <div>
                                <p className="text-sm font-medium text-foreground group-hover:text-teal transition-colors">
                                  {item.label}
                                </p>
                                <p className="text-xs text-medium-grey mt-0.5 leading-relaxed">
                                  {item.description}
                                </p>
                              </div>
                            </Link>
                          ))}
                        </div>
                      </div>
                    </div>
                  )}
                </>
              ) : (
                <Link
                  href={group.href!}
                  className="px-3 py-2 text-sm text-white/80 hover:text-white rounded-md transition-colors"
                >
                  {group.label}
                </Link>
              )}
            </div>
          ))}
        </div>

        {/* Right side — Book a Demo + Mobile hamburger */}
        <div className="flex items-center gap-3">
          <Link
            href="/demo"
            className="hidden sm:inline-flex items-center px-5 py-2.5 bg-teal text-white text-sm font-medium rounded-lg hover:bg-teal/90 transition-colors"
          >
            See how it works
          </Link>

          {/* Mobile hamburger */}
          <button
            ref={mobileMenuTriggerRef}
            className="lg:hidden p-3 text-white/80 hover:text-white min-w-[44px] min-h-[44px]"
            onClick={() => setMobileOpen(!mobileOpen)}
            aria-label={mobileOpen ? "Close menu" : "Open menu"}
            aria-expanded={mobileOpen}
            aria-controls="mobile-menu"
          >
            {mobileOpen ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
          </button>
        </div>
      </div>

      {/* Mobile menu */}
      {mobileOpen && (
        // eslint-disable-next-line jsx-a11y/no-noninteractive-element-interactions
        <div
          ref={mobileMenuRef}
          id="mobile-menu"
          role="dialog"
          aria-modal="true"
          aria-label="Mobile navigation"
          className="lg:hidden fixed inset-0 top-[60px] bg-deep-navy overflow-y-auto"
          onKeyDown={handleMobileMenuKeyDown}
        >
          <div className="px-6 py-6 space-y-2">
            {navGroups.map((group) => (
              <div key={group.label}>
                {group.items ? (
                  <>
                    <button
                      className="w-full flex items-center justify-between px-3 py-3 text-white/90 hover:text-white text-base font-medium"
                      onClick={() => setMobileExpanded(mobileExpanded === group.label ? null : group.label)}
                      aria-expanded={mobileExpanded === group.label}
                    >
                      {group.label}
                      <ChevronDown
                        className={`h-4 w-4 transition-transform duration-200 ${
                          mobileExpanded === group.label ? "rotate-180" : ""
                        }`}
                      />
                    </button>
                    {mobileExpanded === group.label && (
                      <div className="pl-4 pb-2 space-y-1 animate-slide-down">
                        {group.items.map((item) => (
                          <Link
                            key={item.href}
                            href={item.href}
                            onClick={() => setMobileOpen(false)}
                            className="flex items-center gap-3 px-3 py-2.5 rounded-lg hover:bg-white/5 transition-colors"
                          >
                            <item.icon className="h-4 w-4 text-teal shrink-0" />
                            <div>
                              <p className="text-sm text-white/90">{item.label}</p>
                              <p className="text-xs text-white/70">{item.description}</p>
                            </div>
                          </Link>
                        ))}
                      </div>
                    )}
                  </>
                ) : (
                  <Link
                    href={group.href!}
                    onClick={() => setMobileOpen(false)}
                    className="block px-3 py-3 text-white/90 hover:text-white text-base font-medium"
                  >
                    {group.label}
                  </Link>
                )}
              </div>
            ))}

            {/* Mobile CTA */}
            <div className="pt-4 border-t border-white/10">
              <Link
                href="/demo"
                onClick={() => setMobileOpen(false)}
                className="block w-full text-center px-5 py-3 bg-teal text-white font-medium rounded-lg hover:bg-teal/90 transition-colors"
              >
                See how it works
              </Link>
            </div>
          </div>
        </div>
      )}
    </nav>
  );
}
