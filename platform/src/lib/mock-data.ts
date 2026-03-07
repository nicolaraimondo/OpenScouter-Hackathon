import type {
  TestCommission,
  OrgMember,
  Invoice,
  PlanInfo,
  ReportWithActions,
  ReportInsight,
  NdCategory,
} from "@/types/database";

export const MOCK_TESTS: TestCommission[] = [
  {
    id: "475f4da3-6964-4df6-8425-5a66285f15b2",
    organization_id: "4d580aa9-68f0-44a9-8c18-54a08e2ae966",
    title: "Checkout flow for mobile banking app",
    target_url: "https://www.marylebonevillage.com/",
    description: "Test the end-to-end checkout process including card entry, address form, and confirmation.",
    success_criteria: "User completes a purchase without confusion or errors.",
    credentials: null,
    tasks: [
      { id: "t1", title: "Navigate to product page", description: "Find and open a product from the homepage", order: 1 },
      { id: "t2", title: "Add item to cart", description: "Add the product to the shopping cart", order: 2 },
      { id: "t3", title: "Proceed to checkout", description: "Go through the checkout form and complete payment", order: 3 },
    ],
    required_nd_categories: ["adhd", "dyslexia"],
    focus_areas: ["forms", "navigation", "error_handling"],
    max_testers: 5,
    pay_per_session: 2500,
    status: "in_progress",
    created_at: "2026-02-25T10:00:00Z",
    deadline: "2026-03-10T23:59:59Z",
    testers_assigned: 4,
    testers_completed: 2,
    organizations: { name: "FintechCo" },
  },
  {
    id: "test-2",
    organization_id: "org-1",
    title: "Sign-up and onboarding flow",
    target_url: "https://demo.fintech.co/register",
    description: "Test the new user registration and onboarding experience.",
    success_criteria: "User creates account and completes onboarding without dropping off.",
    credentials: null,
    tasks: [
      { id: "t4", title: "Visit signup page", description: "Navigate to the registration form", order: 1 },
      { id: "t5", title: "Fill in registration form", description: "Complete all form fields and submit", order: 2 },
      { id: "t6", title: "Complete onboarding steps", description: "Go through all onboarding screens", order: 3 },
    ],
    required_nd_categories: ["adhd", "autism", "dyslexia"],
    focus_areas: ["forms", "content_readability", "visual_design"],
    max_testers: 3,
    pay_per_session: 2000,
    status: "complete",
    created_at: "2026-02-18T14:30:00Z",
    deadline: "2026-03-01T23:59:59Z",
    testers_assigned: 3,
    testers_completed: 3,
    organizations: { name: "FintechCo" },
  },
  {
    id: "395b5c9e-d79e-461d-a3b8-da5edb0ae86d",
    organization_id: "4d580aa9-68f0-44a9-8c18-54a08e2ae966",
    title: "Search and filter products",
    target_url: "https://www.marylebonevillage.com/",
    description: "Test how users search for and filter products in the catalogue.",
    success_criteria: "User finds a specific product using search and filters within 2 minutes.",
    credentials: null,
    tasks: [
      { id: "t7", title: "Use the search bar", description: "Search for 'savings account'", order: 1 },
      { id: "t8", title: "Apply filters", description: "Use the filter panel to narrow results", order: 2 },
      { id: "t9", title: "Open a product", description: "Select and view a product detail page", order: 3 },
    ],
    required_nd_categories: ["adhd", "dyscalculia"],
    focus_areas: ["navigation", "visual_design", "content_readability"],
    max_testers: 3,
    pay_per_session: 1500,
    status: "recruiting",
    created_at: "2026-03-01T09:00:00Z",
    deadline: "2026-03-14T23:59:59Z",
    testers_assigned: 1,
    testers_completed: 0,
    organizations: { name: "FintechCo" },
  },
  {
    id: "test-4",
    organization_id: "org-1",
    title: "Account settings and password reset",
    target_url: "https://demo.fintech.co/settings",
    description: "Test the account settings page and password reset flow.",
    success_criteria: "User successfully changes password and updates notification preferences.",
    credentials: null,
    tasks: [
      { id: "t10", title: "Navigate to settings", description: "Find the account settings from the dashboard", order: 1 },
      { id: "t11", title: "Change password", description: "Use the change password form", order: 2 },
      { id: "t12", title: "Update notifications", description: "Toggle notification preferences", order: 3 },
    ],
    required_nd_categories: ["dyslexia", "autism"],
    focus_areas: ["forms", "error_handling", "navigation"],
    max_testers: 3,
    pay_per_session: 2000,
    status: "draft",
    created_at: "2026-03-03T08:00:00Z",
    deadline: null,
    testers_assigned: 0,
    testers_completed: 0,
    organizations: { name: "FintechCo" },
  },
  {
    id: "test-5",
    organization_id: "org-1",
    title: "Help centre and support flow",
    target_url: "https://demo.fintech.co/help",
    description: "Test the help centre search and support ticket submission.",
    success_criteria: "User finds a relevant help article or submits a support ticket.",
    credentials: null,
    tasks: [
      { id: "t13", title: "Search help articles", description: "Use the help centre search", order: 1 },
      { id: "t14", title: "Read an article", description: "Open and read a help article", order: 2 },
      { id: "t15", title: "Submit a ticket", description: "Fill in and submit the support form", order: 3 },
    ],
    required_nd_categories: ["adhd", "dyslexia", "autism"],
    focus_areas: ["content_readability", "navigation", "forms"],
    max_testers: 5,
    pay_per_session: 2500,
    status: "analysis",
    created_at: "2026-02-20T11:00:00Z",
    deadline: "2026-03-05T23:59:59Z",
    testers_assigned: 5,
    testers_completed: 5,
    organizations: { name: "FintechCo" },
  },
];

export const MOCK_REPORT_INSIGHTS: ReportInsight[] = [
  {
    id: "ri-1", report_id: "report-1", category: "Forms", title: "Card number field lacks clear error messages",
    description: "When users enter an invalid card number, the error message is vague and does not indicate what is wrong.",
    plain_description: "When someone types a wrong card number, the website just says 'invalid' without explaining what's actually wrong. This is confusing for everyone.",
    severity: "critical", confidence: "high", wcag_criterion: "3.3.1", evidence: {},
    recommendation: "Show specific errors like 'Card number must be 16 digits'.",
    plain_recommendation: "Tell people exactly what's wrong with their card number, like 'You need 16 digits but only typed 12'.",
  },
  {
    id: "ri-2", report_id: "report-1", category: "Navigation", title: "Back button during checkout loses cart data",
    description: "Pressing the browser back button during checkout clears the shopping cart.",
    plain_description: "If someone presses the back button while buying something, everything in their basket disappears. They have to start over.",
    severity: "critical", confidence: "high", wcag_criterion: "3.2.5", evidence: {},
    recommendation: "Preserve cart state when navigating back.",
    plain_recommendation: "Make sure the basket keeps its items even if someone goes back a page.",
  },
  {
    id: "ri-3", report_id: "report-1", category: "Visual", title: "Low contrast on disabled button states",
    description: "Disabled buttons have insufficient colour contrast, making them hard to distinguish.",
    plain_description: "Some buttons that are greyed out are too faint to see properly. People might not realise they're there.",
    severity: "major", confidence: "medium", wcag_criterion: "1.4.3", evidence: {},
    recommendation: "Increase contrast ratio to at least 4.5:1.",
    plain_recommendation: "Make the greyed-out buttons darker so people can actually see them.",
  },
  {
    id: "ri-4", report_id: "report-1", category: "Content", title: "Terms and conditions text too dense",
    description: "Long paragraphs with small text and no headings make the T&C page difficult to scan.",
    plain_description: "The terms and conditions page is a huge wall of tiny text with no sections. It's really hard to find what you're looking for.",
    severity: "major", confidence: "medium", wcag_criterion: "1.4.8", evidence: {},
    recommendation: "Break into sections with clear headings and increase line spacing.",
    plain_recommendation: "Split the text into smaller sections with clear titles, and make the text bigger with more space between lines.",
  },
  {
    id: "ri-5", report_id: "report-1", category: "Interaction", title: "Dropdown closes on scroll",
    description: "The country selector dropdown closes unexpectedly when users scroll within it.",
    plain_description: "When trying to scroll through the list of countries, the list snaps shut. You have to keep reopening it to find your country.",
    severity: "minor", confidence: "high", wcag_criterion: "2.1.1", evidence: {},
    recommendation: "Keep dropdown open until user selects an option or clicks outside.",
    plain_recommendation: "Let people scroll through the country list without it closing on them.",
  },
];

export const MOCK_REPORTS_B2B: ReportWithActions[] = [
  {
    id: "report-1", session_id: "s-1", job_id: "test-2", organization_id: "org-1",
    title: "Sign-up and onboarding flow — Accessibility Report",
    summary: "Testing revealed 2 critical issues with form validation and navigation, 2 major visual/content issues, and 1 minor interaction bug. Overall, the onboarding flow is functional but presents significant friction for neurodivergent users.",
    accessibility_score: 58, wcag_compliance: {}, sentiment_timeline: [
      { timestamp_bucket: "0-30s", dominant_emotion: "neutral", intensity: 0.5 },
      { timestamp_bucket: "30-60s", dominant_emotion: "confused", intensity: 0.7 },
      { timestamp_bucket: "60-90s", dominant_emotion: "frustrated", intensity: 0.8 },
      { timestamp_bucket: "90-120s", dominant_emotion: "neutral", intensity: 0.4 },
    ], created_at: "2026-03-01T16:00:00Z", sent_at: "2026-03-01T16:00:00Z",
    jobs: { title: "Sign-up and onboarding flow" }, organizations: { name: "FintechCo" },
    insights: MOCK_REPORT_INSIGHTS, is_read: true,
  },
  {
    id: "report-2", session_id: "s-2", job_id: "test-5", organization_id: "org-1",
    title: "Help centre and support flow — Accessibility Report",
    summary: "The help centre performs well for most users but search results lack clear headings and the ticket form has no autosave. 1 major and 2 minor issues found.",
    accessibility_score: 74, wcag_compliance: {}, sentiment_timeline: null, created_at: "2026-03-03T10:00:00Z", sent_at: null,
    jobs: { title: "Help centre and support flow" }, organizations: { name: "FintechCo" },
    insights: [], is_read: false,
  },
  {
    id: "report-3", session_id: "s-3", job_id: "test-1", organization_id: "org-1",
    title: "Checkout flow — Accessibility Report (Partial)",
    summary: "2 of 5 testers have completed sessions. Early findings show strong navigation but problematic form inputs. Full report pending remaining sessions.",
    accessibility_score: 65, wcag_compliance: {}, sentiment_timeline: null, created_at: "2026-03-02T14:00:00Z", sent_at: null,
    jobs: { title: "Checkout flow for mobile banking app" }, organizations: { name: "FintechCo" },
    insights: [], is_read: false,
  },
];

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

export const MOCK_ND_PROFILES: { category: NdCategory; label: string; description: string; testerCount: number }[] = [
  { category: "adhd", label: "ADHD", description: "Attention, focus, and impulse differences", testerCount: 24 },
  { category: "dyslexia", label: "Dyslexia", description: "Reading and text processing differences", testerCount: 18 },
  { category: "autism", label: "Autism", description: "Sensory processing and interaction differences", testerCount: 14 },
  { category: "dyscalculia", label: "Dyscalculia", description: "Number and math processing differences", testerCount: 8 },
  { category: "dyspraxia", label: "Dyspraxia", description: "Motor coordination and spatial differences", testerCount: 6 },
  { category: "tourette", label: "Tourette's", description: "Motor and vocal tic differences", testerCount: 4 },
];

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

export const FOCUS_AREAS: { id: string; label: string; description: string }[] = [
  { id: "navigation", label: "Navigation & wayfinding", description: "Can users find their way around?" },
  { id: "forms", label: "Forms & data input", description: "Are forms clear and forgiving?" },
  { id: "content_readability", label: "Content readability", description: "Is content easy to read and understand?" },
  { id: "visual_design", label: "Visual hierarchy & layout", description: "Is the visual structure clear?" },
  { id: "error_handling", label: "Error handling & recovery", description: "Can users recover from mistakes?" },
  { id: "task_completion", label: "Overall task completion", description: "Can users complete their goals?" },
];
