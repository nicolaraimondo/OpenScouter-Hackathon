import { type ClassValue, clsx } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function formatDate(date: Date | string): string {
  return new Intl.DateTimeFormat("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
  }).format(new Date(date));
}

export function formatDuration(seconds: number): string {
  const mins = Math.floor(seconds / 60);
  const secs = seconds % 60;
  return `${mins}:${secs.toString().padStart(2, "0")}`;
}

export function getInitials(name: string): string {
  return name
    .split(" ")
    .map((n) => n[0])
    .join("")
    .toUpperCase()
    .slice(0, 2);
}

export function humanize(str: string): string {
  return str.replaceAll("_", " ");
}

export function getScoreColor(score: number): string {
  if (score >= 80) return "text-success";
  if (score >= 50) return "text-warning";
  return "text-destructive";
}

export function getScoreBoxClasses(score: number): string {
  if (score >= 80) return "bg-success/10 text-success border border-success/25";
  if (score >= 50) return "bg-warning/10 text-warning border border-warning/25";
  return "bg-destructive/10 text-destructive border border-destructive/25";
}

type BadgeVariant = "default" | "success" | "warning" | "destructive" | "outline" | "secondary";

export const SESSION_STATUS_VARIANT: Record<string, BadgeVariant> = {
  scheduled: "default",
  in_progress: "warning",
  completed: "success",
  cancelled: "destructive",
};

export const JOB_STATUS_VARIANT: Record<string, BadgeVariant> = {
  draft: "outline",
  open: "success",
  in_progress: "warning",
  completed: "default",
  closed: "destructive",
};

export const PAYOUT_STATUS_VARIANT: Record<string, BadgeVariant> = {
  pending: "default",
  processing: "warning",
  completed: "success",
  failed: "destructive",
};

export const ROLE_VARIANT: Record<string, BadgeVariant> = {
  admin: "warning",
  tester: "default",
  client: "success",
};

export const SEVERITY_VARIANT: Record<string, BadgeVariant> = {
  critical: "destructive",
  major: "warning",
  minor: "default",
  info: "outline",
};

export const TEST_STATUS_VARIANT: Record<string, BadgeVariant> = {
  draft: "outline",
  recruiting: "default",
  open: "default",
  in_progress: "warning",
  analysis: "secondary",
  complete: "success",
  completed: "success",
  closed: "secondary",
};

export function formatCurrency(pence: number): string {
  return new Intl.NumberFormat("en-GB", {
    style: "currency",
    currency: "GBP",
  }).format(pence / 100);
}
