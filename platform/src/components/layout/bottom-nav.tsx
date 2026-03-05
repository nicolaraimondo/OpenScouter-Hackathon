"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";
import { testerBottomNavItems, clientBottomNavItems } from "@/lib/nav-items";

interface BottomNavProps {
  userRole?: string;
}

export function BottomNav({ userRole = "tester" }: BottomNavProps) {
  const pathname = usePathname();

  const items = userRole === "client" ? clientBottomNavItems : testerBottomNavItems;
  const isActive = (href: string) => pathname.startsWith(href);

  return (
    <nav
      className="fixed bottom-0 left-0 right-0 z-40 md:hidden border-t border-border bg-card safe-area-bottom"
      role="navigation"
      aria-label="Mobile tab navigation"
    >
      <div className="flex items-center justify-around h-16">
        {items.map((item) => (
          <Link
            key={item.href}
            href={item.href}
            className={cn(
              "flex flex-col items-center justify-center gap-1 py-2 px-3 min-w-[44px] min-h-[44px] rounded-lg transition-colors",
              isActive(item.href)
                ? "text-primary"
                : "text-muted-foreground"
            )}
            aria-current={isActive(item.href) ? "page" : undefined}
          >
            <item.icon className="h-5 w-5" />
            <span className="text-xs font-medium">{item.label}</span>
          </Link>
        ))}
      </div>
    </nav>
  );
}
