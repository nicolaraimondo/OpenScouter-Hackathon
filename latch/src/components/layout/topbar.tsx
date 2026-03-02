"use client";

import { Avatar } from "@/components/ui/avatar";
import { Bell, Search } from "lucide-react";

interface TopbarProps {
  title?: string;
  userName?: string;
  userAvatar?: string | null;
}

export function Topbar({
  title,
  userName = "User",
  userAvatar,
}: TopbarProps) {
  return (
    <header className="flex h-14 items-center justify-between border-b border-border bg-background px-6">
      <div className="flex items-center gap-4">
        {title && (
          <h1 className="font-mono text-sm font-semibold uppercase tracking-wider">
            {title}
          </h1>
        )}
      </div>

      <div className="flex items-center gap-3">
        {/* Search */}
        <button
          className="flex h-8 w-8 items-center justify-center text-muted-foreground hover:text-foreground transition-colors"
          aria-label="Search"
        >
          <Search className="h-4 w-4" />
        </button>

        {/* Notifications */}
        <button
          className="relative flex h-8 w-8 items-center justify-center text-muted-foreground hover:text-foreground transition-colors"
          aria-label="Notifications"
        >
          <Bell className="h-4 w-4" />
          <span className="absolute right-1 top-1 h-2 w-2 rounded-full bg-destructive" />
        </button>

        {/* User */}
        <div className="flex items-center gap-2 pl-2 border-l border-border">
          <Avatar name={userName} src={userAvatar} size="sm" />
          <span className="text-sm text-muted-foreground hidden sm:inline">
            {userName}
          </span>
        </div>
      </div>
    </header>
  );
}
