import {
  LayoutDashboard,
  Briefcase,
  Video,
  FileText,
  Settings,
  Shield,
  Users,
  CreditCard,
  FlaskConical,
  Wallet,
} from "lucide-react";

export interface NavItem {
  label: string;
  href: string;
  icon: React.ComponentType<{ className?: string }>;
  roles?: string[];
}

export const testerNavItems: NavItem[] = [
  { label: "Dashboard", href: "/dashboard", icon: LayoutDashboard },
  { label: "Jobs", href: "/jobs", icon: Briefcase },
  { label: "Sessions", href: "/sessions", icon: Video },
  { label: "Reports", href: "/reports", icon: FileText },
  { label: "Earnings", href: "/earnings", icon: Wallet },
  { label: "Settings", href: "/settings", icon: Settings },
];

export const clientNavItems: NavItem[] = [
  { label: "Dashboard", href: "/dashboard", icon: LayoutDashboard },
  { label: "Tests", href: "/tests", icon: FlaskConical },
  { label: "Reports", href: "/reports", icon: FileText },
  { label: "Team", href: "/settings/team", icon: Users },
  { label: "Billing", href: "/settings/billing", icon: CreditCard },
  { label: "Settings", href: "/settings", icon: Settings },
];

export const adminItems: NavItem[] = [
  { label: "Users", href: "/admin/users", icon: Users, roles: ["admin"] },
  { label: "Manage Jobs", href: "/admin/jobs", icon: Shield, roles: ["admin"] },
  { label: "Sessions", href: "/admin/sessions", icon: Video, roles: ["admin"] },
  { label: "Payouts", href: "/admin/payouts", icon: CreditCard, roles: ["admin"] },
];

// Bottom nav items — subset of main nav for mobile tab bar
export const testerBottomNavItems: NavItem[] = [
  { label: "Jobs", href: "/jobs", icon: Briefcase },
  { label: "Sessions", href: "/sessions", icon: Video },
  { label: "Earnings", href: "/earnings", icon: Wallet },
  { label: "Settings", href: "/settings", icon: Settings },
];

export const clientBottomNavItems: NavItem[] = [
  { label: "Tests", href: "/tests", icon: FlaskConical },
  { label: "Reports", href: "/reports", icon: FileText },
  { label: "Billing", href: "/settings/billing", icon: CreditCard },
  { label: "Settings", href: "/settings", icon: Settings },
];
