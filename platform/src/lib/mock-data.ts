import type {
  OrgMember,
  Invoice,
  PlanInfo,
  NdCategory,
} from "@/types/database";

// ─── Reference / config data (not mock) ───

export const MOCK_ND_PROFILES: { category: NdCategory; label: string; description: string; testerCount: number }[] = [
  { category: "adhd", label: "ADHD", description: "Attention, focus, and impulse differences", testerCount: 24 },
  { category: "dyslexia", label: "Dyslexia", description: "Reading and text processing differences", testerCount: 18 },
  { category: "autism", label: "Autism", description: "Sensory processing and interaction differences", testerCount: 14 },
  { category: "dyscalculia", label: "Dyscalculia", description: "Number and math processing differences", testerCount: 8 },
  { category: "dyspraxia", label: "Dyspraxia", description: "Motor coordination and spatial differences", testerCount: 6 },
  { category: "tourette", label: "Tourette's", description: "Motor and vocal tic differences", testerCount: 4 },
];

export const FOCUS_AREAS: { id: string; label: string; description: string }[] = [
  { id: "navigation", label: "Navigation & wayfinding", description: "Can users find their way around?" },
  { id: "forms", label: "Forms & data input", description: "Are forms clear and forgiving?" },
  { id: "content_readability", label: "Content readability", description: "Is content easy to read and understand?" },
  { id: "visual_design", label: "Visual hierarchy & layout", description: "Is the visual structure clear?" },
  { id: "error_handling", label: "Error handling & recovery", description: "Can users recover from mistakes?" },
  { id: "task_completion", label: "Overall task completion", description: "Can users complete their goals?" },
];

// ─── Mock data kept for non-demo pages (billing, team, earnings) ───

export const MOCK_TEAM: OrgMember[] = [
  {
    id: "m-1", organization_id: "org-1", user_id: "u-1", role: "admin", created_at: "2026-01-15T10:00:00Z",
    profiles: { full_name: "Sarah Chen", email: "sarah@fintechco.com", avatar_url: null },
  },
  {
    id: "m-2", organization_id: "org-1", user_id: "u-2", role: "member", created_at: "2026-02-01T09:00:00Z",
    profiles: { full_name: "James Wright", email: "james@fintechco.com", avatar_url: null },
  },
  {
    id: "m-3", organization_id: "org-1", user_id: "u-3", role: "member", created_at: "2026-02-10T14:00:00Z",
    profiles: { full_name: "Priya Patel", email: "priya@fintechco.com", avatar_url: null },
  },
  {
    id: "m-4", organization_id: "org-1", user_id: "u-4", role: "viewer", created_at: "2026-02-20T11:00:00Z",
    profiles: { full_name: "Tom Richardson", email: "tom@fintechco.com", avatar_url: null },
  },
];

export const MOCK_INVOICES: Invoice[] = [
  { id: "inv-1", date: "2026-03-01", description: "Growth Plan — March 2026", amount: 400000, status: "paid" },
  { id: "inv-2", date: "2026-02-01", description: "Growth Plan — February 2026", amount: 400000, status: "paid" },
  { id: "inv-3", date: "2026-01-01", description: "Growth Plan — January 2026", amount: 400000, status: "paid" },
  { id: "inv-4", date: "2025-12-01", description: "Starter Plan — December 2025", amount: 200000, status: "paid" },
  { id: "inv-5", date: "2025-11-01", description: "Starter Plan — November 2025", amount: 200000, status: "paid" },
];

export const MOCK_PLAN: PlanInfo = {
  name: "Growth",
  price: 400000,
  tests_limit: 12,
  tests_used: 8,
  renewal_date: "2026-04-01",
};

export interface EarningEntry {
  id: string;
  date: string;
  testName: string;
  amount: number;
  status: "paid" | "pending" | "processing";
}

export const MOCK_EARNINGS: EarningEntry[] = [
  { id: "e-1", date: "2026-03-01", testName: "Checkout flow for fintech app", amount: 2500, status: "processing" },
  { id: "e-2", date: "2026-02-28", testName: "Signup form for SaaS platform", amount: 2000, status: "processing" },
  { id: "e-3", date: "2026-02-25", testName: "Product search for e-commerce", amount: 3000, status: "paid" },
  { id: "e-4", date: "2026-02-20", testName: "Navigation flow for banking app", amount: 2500, status: "paid" },
  { id: "e-5", date: "2026-02-15", testName: "Onboarding flow for health app", amount: 3500, status: "paid" },
  { id: "e-6", date: "2026-02-10", testName: "Settings page for CRM tool", amount: 1500, status: "paid" },
  { id: "e-7", date: "2026-02-05", testName: "Search & filter for job board", amount: 2000, status: "paid" },
  { id: "e-8", date: "2026-01-28", testName: "Checkout flow for grocery app", amount: 2500, status: "paid" },
  { id: "e-9", date: "2026-01-20", testName: "Registration for education platform", amount: 4000, status: "paid" },
  { id: "e-10", date: "2026-01-15", testName: "Dashboard for analytics tool", amount: 2000, status: "paid" },
  { id: "e-11", date: "2026-01-10", testName: "Form submission for insurance", amount: 3000, status: "paid" },
  { id: "e-12", date: "2025-12-20", testName: "Mobile nav for travel app", amount: 2500, status: "paid" },
  { id: "e-13", date: "2025-12-15", testName: "Error handling for payment flow", amount: 3000, status: "paid" },
  { id: "e-14", date: "2025-11-25", testName: "Accessibility audit for news site", amount: 2500, status: "paid" },
  { id: "e-15", date: "2025-11-10", testName: "Content readability for gov.uk", amount: 3500, status: "paid" },
];

export const MOCK_EARNINGS_SUMMARY = {
  totalEarned: 47500,
  pending: 4500,
  nextPaymentDate: "Friday 7 March",
};
