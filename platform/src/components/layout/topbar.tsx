"use client";

import { Avatar } from "@/components/ui/avatar";
import { CalmModeToggle } from "@/components/ui/calm-mode-toggle";
import { Bell, Menu, Search } from "lucide-react";

interface TopbarProps {
  title?: string;
  userName?: string;
  userAvatar?: string | null;
  onMenuClick?: () => void;
}

export function Topbar({
  title,
  userName = "User",
  userAvatar,
  onMenuClick,
}: TopbarProps) {
  return (
    <header className="flex h-14 items-center justify-between border-b border-border bg-card px-4 md:px-6">
      <div className="flex items-center gap-3">
        {/* Mobile hamburger */}
        {onMenuClick && (
          <button
            onClick={onMenuClick}
            className="flex h-11 w-11 items-center justify-center rounded-lg text-muted-foreground hover:text-foreground hover:bg-secondary transition-colors md:hidden"
            aria-label="Open menu"
          >
            <Menu className="h-5 w-5" />
          </button>
        )}
        {title && (
          <h1 className="text-b2b-h3 text-foreground truncate">
            {title}
          </h1>
        )}
      </div>

      <div className="flex items-center gap-2 md:gap-3">
        {/* Search */}
        <button
          className="flex h-11 w-11 items-center justify-center rounded-lg text-muted-foreground hover:text-foreground hover:bg-secondary transition-colors"
          aria-label="Search"
        >
          <Search className="h-4 w-4" />
        </button>

        {/* Notifications */}
        <button
          className="relative flex h-11 w-11 items-center justify-center rounded-lg text-muted-foreground hover:text-foreground hover:bg-secondary transition-colors"
          aria-label="Notifications"
        >
          <Bell className="h-4 w-4" />
          <span className="absolute right-2 top-2 h-2 w-2 rounded-full bg-destructive" aria-hidden="true" />
        </button>

        {/* Calm Mode Toggle */}
        <CalmModeToggle />

        {/* User */}
        <div className="flex items-center gap-2 pl-2 md:pl-3 border-l border-border">
          <Avatar name={userName} src={userAvatar} size="sm" />
          <span className="text-sm text-muted-foreground hidden sm:inline">
            {userName}
          </span>
        </div>
      </div>
    </header>
  );
}
