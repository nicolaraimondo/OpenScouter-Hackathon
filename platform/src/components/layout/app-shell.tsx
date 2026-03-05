"use client";

import { useState, useEffect } from "react";
import { Sidebar } from "./sidebar";
import { Topbar } from "./topbar";
import { MobileDrawer } from "./mobile-drawer";
import { BottomNav } from "./bottom-nav";

interface AppShellProps {
  children: React.ReactNode;
  title?: string;
  userRole?: string;
  userName?: string;
  userAvatar?: string | null;
}

export function AppShell({
  children,
  title,
  userRole,
  userName,
  userAvatar,
}: AppShellProps) {
  const [drawerOpen, setDrawerOpen] = useState(false);

  // Set data-portal attribute based on user role for CSS token switching
  useEffect(() => {
    if (userRole === "tester") {
      document.documentElement.setAttribute("data-portal", "tester");
    } else {
      document.documentElement.removeAttribute("data-portal");
    }
    return () => {
      document.documentElement.removeAttribute("data-portal");
    };
  }, [userRole]);

  return (
    <div className="flex h-screen overflow-hidden">
      {/* Desktop sidebar — hidden on mobile */}
      <Sidebar userRole={userRole} className="hidden md:flex" />

      {/* Mobile drawer */}
      <MobileDrawer
        userRole={userRole}
        isOpen={drawerOpen}
        onClose={() => setDrawerOpen(false)}
      />

      <div className="flex flex-1 flex-col overflow-hidden">
        <Topbar
          title={title}
          userName={userName}
          userAvatar={userAvatar}
          onMenuClick={() => setDrawerOpen(true)}
        />
        <main
          id="main-content"
          className="flex-1 overflow-y-auto p-4 md:p-6 pb-20 md:pb-6"
        >
          {children}
        </main>
      </div>

      {/* Mobile bottom nav */}
      <BottomNav userRole={userRole} />
    </div>
  );
}
