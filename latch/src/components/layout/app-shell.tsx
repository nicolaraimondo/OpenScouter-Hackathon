"use client";

import { Sidebar } from "./sidebar";
import { Topbar } from "./topbar";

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
  return (
    <div className="flex h-screen overflow-hidden">
      <Sidebar userRole={userRole} />
      <div className="flex flex-1 flex-col overflow-hidden">
        <Topbar title={title} userName={userName} userAvatar={userAvatar} />
        <main className="flex-1 overflow-y-auto p-6">{children}</main>
      </div>
    </div>
  );
}
