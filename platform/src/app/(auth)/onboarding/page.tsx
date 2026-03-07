"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { MessageCircle, ExternalLink as ExternalLinkIcon, Loader2 } from "lucide-react";
import { useTelegramPoll } from "@/hooks/use-telegram-poll";
import type { NdCategory, UserJourney } from "@/types/database";

// ── Tester constants ────────────────────────────────────────────────

const ND_OPTIONS: { id: string; value: NdCategory; label: string }[] = [
  { id: "adhd-i", value: "adhd", label: "ADHD — Inattentive" },
  { id: "adhd-h", value: "adhd", label: "ADHD — Hyperactive" },
  { id: "adhd-c", value: "adhd", label: "ADHD — Combined" },
  { id: "dyslexia", value: "dyslexia", label: "Dyslexia" },
  { id: "dyscalculia", value: "dyscalculia", label: "Dyscalculia" },
  { id: "autism", value: "autism", label: "Autism" },
  { id: "dyspraxia", value: "dyspraxia", label: "Dyspraxia" },
  { id: "tourette", value: "tourette", label: "Tourette's" },
  { id: "other", value: "other", label: "Other" },
];

const DEVICE_OPTIONS = ["Desktop", "Laptop", "Tablet", "Phone"];

const COUNTRY_LIST = [
  "United Kingdom", "United States", "Canada", "Australia", "Germany",
  "France", "Netherlands", "Ireland", "India", "Other",
];

const DIAGNOSTIC_STATUSES = [
  "Formally diagnosed",
  "Self-identified",
  "Awaiting assessment",
  "Prefer not to say",
];

const FONT_SIZE_OPTIONS = ["Small", "Default", "Large", "Extra Large"];
const THEME_OPTIONS = ["Light", "Dark", "High contrast"];

// ── Client constants ────────────────────────────────────────────────

const INDUSTRY_OPTIONS = [
  "Technology", "Finance", "Healthcare", "Education", "E-commerce",
  "Government", "Other",
];
const COMPANY_SIZE_OPTIONS = ["1-10", "11-50", "51-200", "201-1000", "1000+"];
const PRIMARY_GOAL_OPTIONS = [
  "Improve accessibility compliance",
  "Increase conversion rates",
  "Both",
  "Just exploring",
];
const TEAM_SIZE_OPTIONS = ["Just me", "2-5", "6-10", "10+"];

function createEmptyJourney(): UserJourney {
  return { title: "", url: "", steps: [], successCriteria: "" };
}

// ── Component ───────────────────────────────────────────────────────

export default function OnboardingPage() {
  const router = useRouter();
  const supabase = createClient();

  const [loading, setLoading] = useState(false);
  const [userRole, setUserRole] = useState<"tester" | "client" | null>(null);

  // Tester state
  const [activeTab, setActiveTab] = useState<"about" | "brain" | "preferences">("about");
  const [displayName, setDisplayName] = useState("");
  const [country, setCountry] = useState("");
  const [devices, setDevices] = useState<string[]>([]);
  const [availability, setAvailability] = useState(3);
  const [selectedNdCards, setSelectedNdCards] = useState<string[]>([]);
  const [selfDescription, setSelfDescription] = useState("");
  const [diagnosticStatus, setDiagnosticStatus] = useState("");
  const [fontSizePref, setFontSizePref] = useState("Default");
  const [themePref, setThemePref] = useState("Dark");
  const [reduceAnimations, setReduceAnimations] = useState(true);
  const [notifEmail, setNotifEmail] = useState(true);
  const [notifInApp, setNotifInApp] = useState(true);
  const [notifSms, setNotifSms] = useState(false);
  const [userId, setUserId] = useState<string | null>(null);
  const { isConnected: telegramConnected, isPolling: telegramPolling, hasTimedOut: telegramTimedOut, startPolling: startTelegramPoll } = useTelegramPoll({ userId });
  const [pollingElapsed, setPollingElapsed] = useState(0);
  useEffect(() => {
    if (!telegramPolling) { setPollingElapsed(0); return; }
    const t = setInterval(() => setPollingElapsed(s => s + 1), 1000);
    return () => clearInterval(t);
  }, [telegramPolling]);

  // Client state
  const [clientStep, setClientStep] = useState(1);
  const [companyWebsite, setCompanyWebsite] = useState("");
  const [industry, setIndustry] = useState("");
  const [companySize, setCompanySize] = useState("");
  const [primaryGoal, setPrimaryGoal] = useState("");
  const [teamSize, setTeamSize] = useState("");
  const [journeys, setJourneys] = useState<UserJourney[]>([createEmptyJourney()]);

  useEffect(() => {
    async function fetchRole() {
      const { data: { user } } = await supabase.auth.getUser();
      const role = user?.user_metadata?.role as "tester" | "client" | undefined;
      setUserRole(role ?? "tester");
      if (user?.user_metadata?.full_name) setDisplayName(user.user_metadata.full_name);
      if (user?.id) setUserId(user.id);
    }
    fetchRole();
  }, [supabase.auth]);

  // ── Tester helpers ────────────────────────────────────────────────

  function toggleNdCard(cardId: string) {
    setSelectedNdCards((prev) =>
      prev.includes(cardId) ? prev.filter((c) => c !== cardId) : [...prev, cardId]
    );
  }

  function toggleDevice(device: string) {
    setDevices((prev) =>
      prev.includes(device) ? prev.filter((d) => d !== device) : [...prev, device]
    );
  }

  const ndCategories: NdCategory[] = Array.from(
    new Set(selectedNdCards.map((id) => ND_OPTIONS.find((o) => o.id === id)?.value).filter((v): v is NdCategory => !!v))
  );

  const hasMinimumProfile = ndCategories.length >= 1;
  const aboutComplete = displayName.trim().length > 0;
  const brainComplete = ndCategories.length > 0;
  const completionPct = Math.round(((aboutComplete ? 1 : 0) + (brainComplete ? 1 : 0) + 1) / 3 * 100);

  async function handleTesterSubmit() {
    setLoading(true);
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (user) {
        // Check if webhook already wrote a telegram_chat_id before the profile row exists
        const { data: existing } = await supabase
          .from("tester_profiles")
          .select("telegram_chat_id")
          .eq("user_id", user.id)
          .maybeSingle();

        if (existing) {
          // Row already exists (webhook created it via upsert) — update it
          const { error } = await supabase.from("tester_profiles").update({
            nd_categories: ndCategories,
            bio: selfDescription || null,
            age_range: null,
            assistive_tech: [],
            device_preferences: devices,
            onboarding_completed: true,
          }).eq("user_id", user.id);
          if (error) console.warn("Tester profile update skipped:", error.message);
        } else {
          // No row yet — insert fresh
          const { error } = await supabase.from("tester_profiles").insert({
            user_id: user.id,
            nd_categories: ndCategories,
            bio: selfDescription || null,
            age_range: null,
            assistive_tech: [],
            device_preferences: devices,
            onboarding_completed: true,
          });
          if (error) console.warn("Tester profile save skipped:", error.message);
        }
      }
    } catch (err) {
      console.warn("Onboarding DB error (continuing to dashboard):", err);
    }

    router.push("/dashboard");
    router.refresh();
  }


  // ── Client helpers ────────────────────────────────────────────────

  function updateJourney(index: number, field: keyof UserJourney, value: string | string[]) {
    setJourneys((prev) => {
      const copy = [...prev];
      copy[index] = { ...copy[index], [field]: value };
      return copy;
    });
  }

  function addJourney() {
    setJourneys((prev) => [...prev, createEmptyJourney()]);
  }

  function removeJourney(index: number) {
    setJourneys((prev) => prev.filter((_, i) => i !== index));
  }

  function parseSteps(raw: string): string[] {
    return raw.split("\n").map((line) => line.replace(/^\d+\.\s*/, ""));
  }

  const hasValidJourneys = journeys.length >= 1 && journeys.every((j) => j.title.trim() && j.url.trim());

  async function handleClientSubmit() {
    setLoading(true);
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) {
        router.push("/dashboard");
        return;
      }

      const companyName = user.user_metadata?.company_name ?? "My Company";

      const { data: org, error: orgError } = await supabase
        .from("organizations")
        .insert({
          name: companyName,
          website: companyWebsite || null,
          industry: industry || null,
          company_size: companySize || null,
          primary_goal: primaryGoal || null,
          journeys,
        })
        .select("id")
        .single();

      if (!orgError && org) {
        await supabase.from("org_members").insert({
          user_id: user.id,
          organization_id: org.id,
          role: "admin",
        });
      } else {
        console.warn("Org creation skipped (table may not exist yet):", orgError?.message);
      }
    } catch (err) {
      console.warn("Onboarding DB error (continuing to dashboard):", err);
    }

    // Persist journeys to localStorage so they appear on the Tests page
    if (typeof window !== "undefined" && journeys.length > 0) {
      const existing = JSON.parse(localStorage.getItem("os_user_tests") ?? "[]");
      const companyName = (await supabase.auth.getUser()).data.user?.user_metadata?.company_name ?? "My Company";
      const newTests = journeys
        .filter((j) => j.title.trim())
        .map((j, i) => ({
          id: `user-test-${Date.now()}-${i}`,
          organization_id: "user-org",
          title: j.title,
          target_url: j.url,
          description: j.steps.filter(Boolean).join(". ") || "User-created test",
          success_criteria: j.successCriteria || "",
          credentials: null,
          tasks: j.steps.filter(Boolean).map((s, idx) => ({
            id: `ut-${Date.now()}-${idx}`,
            title: s,
            description: s,
            order: idx + 1,
          })),
          required_nd_categories: [],
          focus_areas: [],
          max_testers: 5,
          pay_per_session: 2500,
          status: "recruiting",
          created_at: new Date().toISOString(),
          deadline: null,
          testers_assigned: 0,
          testers_completed: 0,
          organizations: { name: companyName },
        }));
      localStorage.setItem("os_user_tests", JSON.stringify([...existing, ...newTests]));
    }

    router.push("/dashboard");
    router.refresh();
  }

  // ── Loading ───────────────────────────────────────────────────────

  if (userRole === null) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background">
        <p className="text-sm text-muted-foreground">Loading...</p>
      </div>
    );
  }

  // ── CLIENT ONBOARDING ─────────────────────────────────────────────

  if (userRole === "client") {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background">
        <div className="w-full max-w-lg space-y-6 p-6">
          <div className="flex items-center gap-2">
            {[1, 2].map((s) => (
              <div key={s} className={`h-1 flex-1 transition-colors ${s <= clientStep ? "bg-primary" : "bg-border"}`} />
            ))}
          </div>
          <div className="space-y-1">
            <h1 className="text-lg font-semibold">
              {clientStep === 1 ? "Company Details" : "User Journeys & Success Criteria"}
            </h1>
            <p className="text-sm text-muted-foreground">
              {clientStep === 1 ? "Tell us about your organization" : "Describe the flows you want testers to evaluate."}
            </p>
          </div>

          {clientStep === 1 && (
            <div className="space-y-4">
              <div className="space-y-2">
                <label htmlFor="companyWebsite" className="text-sm font-medium text-muted-foreground">Company Website</label>
                <Input id="companyWebsite" type="url" placeholder="https://yourcompany.com" value={companyWebsite} onChange={(e) => setCompanyWebsite(e.target.value)} required />
              </div>
              <div className="space-y-2">
                <label htmlFor="industry" className="text-sm font-medium text-muted-foreground">Industry</label>
                <Select id="industry" value={industry} onChange={(e) => setIndustry(e.target.value)} required>
                  <option value="" disabled>Select industry</option>
                  {INDUSTRY_OPTIONS.map((opt) => <option key={opt} value={opt}>{opt}</option>)}
                </Select>
              </div>
              <div className="space-y-2">
                <label htmlFor="companySize" className="text-sm font-medium text-muted-foreground">Company Size</label>
                <Select id="companySize" value={companySize} onChange={(e) => setCompanySize(e.target.value)} required>
                  <option value="" disabled>Select company size</option>
                  {COMPANY_SIZE_OPTIONS.map((opt) => <option key={opt} value={opt}>{opt}</option>)}
                </Select>
              </div>
              <div className="space-y-2">
                <label htmlFor="primaryGoal" className="text-sm font-medium text-muted-foreground">Primary Goal</label>
                <Select id="primaryGoal" value={primaryGoal} onChange={(e) => setPrimaryGoal(e.target.value)} required>
                  <option value="" disabled>Select your goal</option>
                  {PRIMARY_GOAL_OPTIONS.map((opt) => <option key={opt} value={opt}>{opt}</option>)}
                </Select>
              </div>
              <div className="space-y-2">
                <label htmlFor="teamSize" className="text-sm font-medium text-muted-foreground">Team Size</label>
                <Select id="teamSize" value={teamSize} onChange={(e) => setTeamSize(e.target.value)} required>
                  <option value="" disabled>Select team size</option>
                  {TEAM_SIZE_OPTIONS.map((opt) => <option key={opt} value={opt}>{opt}</option>)}
                </Select>
              </div>
            </div>
          )}

          {clientStep === 2 && (
            <div className="space-y-4">
              <p className="text-sm font-medium text-muted-foreground">What user journeys do you want tested?</p>
              {journeys.map((journey, idx) => (
                <Card key={idx}>
                  <CardHeader className="flex flex-row items-center justify-between">
                    <CardTitle className="text-sm">Journey {idx + 1}</CardTitle>
                    {journeys.length > 1 && (
                      <Button variant="ghost" size="sm" className="text-destructive hover:text-destructive" onClick={() => removeJourney(idx)}>Remove</Button>
                    )}
                  </CardHeader>
                  <CardContent className="space-y-3">
                    <div className="space-y-1.5">
                      <label htmlFor={`journey-${idx}-title`} className="text-sm font-medium text-muted-foreground">Journey Title</label>
                      <Input id={`journey-${idx}-title`} placeholder="e.g. Checkout flow" value={journey.title} onChange={(e) => updateJourney(idx, "title", e.target.value)} required />
                    </div>
                    <div className="space-y-1.5">
                      <label htmlFor={`journey-${idx}-url`} className="text-sm font-medium text-muted-foreground">Starting URL</label>
                      <Input id={`journey-${idx}-url`} type="url" placeholder="https://yoursite.com/checkout" value={journey.url} onChange={(e) => updateJourney(idx, "url", e.target.value)} required />
                    </div>
                    <div className="space-y-1.5">
                      <label htmlFor={`journey-${idx}-steps`} className="text-sm font-medium text-muted-foreground">Step-by-step Instructions</label>
                      <Textarea id={`journey-${idx}-steps`} placeholder={"1. Go to the homepage\n2. Add an item to cart\n3. Proceed to checkout"} value={journey.steps.join("\n")} onChange={(e) => updateJourney(idx, "steps", parseSteps(e.target.value))} rows={4} />
                    </div>
                    <div className="space-y-1.5">
                      <label htmlFor={`journey-${idx}-criteria`} className="text-sm font-medium text-muted-foreground">Success Criteria</label>
                      <Textarea id={`journey-${idx}-criteria`} placeholder="User completes purchase without confusion" value={journey.successCriteria} onChange={(e) => updateJourney(idx, "successCriteria", e.target.value)} rows={2} />
                    </div>
                  </CardContent>
                </Card>
              ))}
              <Button variant="outline" className="w-full" onClick={addJourney}>+ Add another journey</Button>
            </div>
          )}

          <div className="flex gap-3">
            {clientStep > 1 && <Button variant="outline" onClick={() => setClientStep(clientStep - 1)}>Back</Button>}
            {clientStep < 2 ? (
              <Button className="flex-1" onClick={() => setClientStep(clientStep + 1)} disabled={!companyWebsite || !industry || !companySize || !primaryGoal || !teamSize}>Continue</Button>
            ) : (
              <Button className="flex-1" onClick={handleClientSubmit} disabled={loading || !hasValidJourneys}>
                {loading ? "Setting up..." : "Launch Dashboard"}
              </Button>
            )}
          </div>
        </div>
      </div>
    );
  }

  // ── TESTER ONBOARDING (3-tab layout per spec) ─────────────────────

  const tabs = [
    { id: "about" as const, label: "About You" },
    { id: "brain" as const, label: "Your Brain" },
    { id: "preferences" as const, label: "Your Preferences" },
  ];

  return (
    <div className="flex min-h-screen items-center justify-center bg-background">
      <div className="w-full max-w-lg space-y-6 p-6">
        {/* Progress bar */}
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-xs text-muted-foreground">Profile {completionPct}% complete</span>
          </div>
          <div className="h-3 w-full bg-border rounded-full overflow-hidden" role="progressbar" aria-valuenow={completionPct} aria-valuemin={0} aria-valuemax={100} aria-label="Profile completion">
            <div className="h-full bg-primary transition-all duration-300 rounded-full" style={{ width: `${completionPct}%` }} />
          </div>
        </div>

        {/* Tab navigation */}
        <div className="flex gap-1 bg-muted/50 p-1 rounded-lg overflow-x-auto" role="tablist" aria-label="Onboarding sections">
          {tabs.map((tab) => (
            <button
              key={tab.id}
              id={`tab-${tab.id}`}
              type="button"
              role="tab"
              aria-selected={activeTab === tab.id}
              aria-controls={`panel-${tab.id}`}
              tabIndex={activeTab === tab.id ? 0 : -1}
              onClick={() => setActiveTab(tab.id)}
              className={`shrink-0 flex-1 min-w-[5rem] py-2 text-sm font-medium rounded-md transition-colors ${
                activeTab === tab.id ? "bg-card text-foreground shadow-sm" : "text-muted-foreground hover:text-foreground"
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {/* Tab 1: About You */}
        {activeTab === "about" && (
          <div className="space-y-4" role="tabpanel" id="panel-about" aria-labelledby="tab-about">
            <div className="space-y-2">
              <label htmlFor="displayName" className="text-sm font-medium text-muted-foreground">Display Name</label>
              <Input id="displayName" placeholder="How you want to appear to clients" value={displayName} onChange={(e) => setDisplayName(e.target.value)} />
              <p className="text-xs text-muted-foreground">First name or a chosen alias.</p>
            </div>
            <div className="space-y-2">
              <label htmlFor="country" className="text-sm font-medium text-muted-foreground">Country</label>
              <Select id="country" value={country} onChange={(e) => setCountry(e.target.value)}>
                <option value="">Select country</option>
                {COUNTRY_LIST.map((c) => <option key={c} value={c}>{c}</option>)}
              </Select>
              <p className="text-xs text-muted-foreground">Used for timezone matching.</p>
            </div>
            <div className="space-y-2">
              <p className="text-sm font-medium text-muted-foreground">Devices Available</p>
              <div className="grid grid-cols-2 gap-2">
                {DEVICE_OPTIONS.map((device) => (
                  <button
                    key={device}
                    type="button"
                    aria-pressed={devices.includes(device)}
                    onClick={() => toggleDevice(device)}
                    className={`px-3 py-2 text-sm text-left rounded-lg border transition-colors ${
                      devices.includes(device) ? "border-primary bg-primary/10 text-primary" : "border-border text-muted-foreground hover:border-primary/50"
                    }`}
                  >
                    {device}
                  </button>
                ))}
              </div>
              <p className="text-xs text-muted-foreground">Determines which tests you&apos;re eligible for.</p>
            </div>

            {/* Telegram connection */}
            <div className="space-y-3 rounded-lg border border-primary/30 bg-primary/5 p-4">
              <div className="flex items-center gap-2">
                <MessageCircle className="h-4 w-4 text-primary" />
                <p className="text-sm font-medium">Connect Telegram</p>
              </div>
              <p className="text-sm text-muted-foreground">
                We send job offers and test links to your Telegram. This is how you&apos;ll accept and start testing jobs.
              </p>
              {telegramConnected ? (
                <div className="flex items-center gap-2 rounded-lg bg-green-500/10 border border-green-500/30 px-3 py-2">
                  <span className="text-green-500 text-sm">✓</span>
                  <p className="text-sm text-green-500">Telegram connected</p>
                </div>
              ) : telegramPolling ? (
                <div className="space-y-3">
                  <div className="flex items-center gap-2 rounded-lg bg-amber-500/10 border border-amber-500/30 px-3 py-2">
                    <Loader2 className="h-4 w-4 text-amber-500 animate-spin" />
                    <p className="text-sm text-amber-600">
                      Waiting for connection — tap Start in the bot
                    </p>
                  </div>
                  <a
                    href={`https://t.me/${process.env.NEXT_PUBLIC_TELEGRAM_BOT_USERNAME || "openscouter_jobs_bot"}?start=${userId || ""}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center justify-center gap-2 w-full h-10 px-4 rounded-lg border border-[#2AABEE] text-[#2AABEE] text-sm font-medium hover:bg-[#2AABEE]/10 transition-colors"
                  >
                    <ExternalLinkIcon className="h-4 w-4" />
                    Re-open Telegram
                  </a>
                  {pollingElapsed > 10 && (
                    <div className="rounded-lg bg-muted/50 border border-border px-3 py-2 space-y-1.5">
                      <p className="text-xs text-muted-foreground">Not connecting? Copy and send this in the bot chat:</p>
                      <button
                        type="button"
                        onClick={() => navigator.clipboard.writeText(`/start ${userId}`)}
                        className="block w-full text-left bg-muted px-2 py-1 rounded text-xs font-mono select-all cursor-pointer hover:bg-muted/80 transition-colors"
                      >
                        /start {userId}
                      </button>
                      <p className="text-xs text-muted-foreground">Tap to copy, then paste in the Telegram bot chat.</p>
                    </div>
                  )}
                </div>
              ) : telegramTimedOut ? (
                <div className="space-y-3">
                  <div className="flex items-center gap-2 rounded-lg bg-red-500/10 border border-red-500/30 px-3 py-2">
                    <p className="text-sm text-red-600">
                      Connection timed out. Make sure you tapped <strong>Start</strong> in the Telegram bot, then try again.
                    </p>
                  </div>
                  <a
                    href={`https://t.me/${process.env.NEXT_PUBLIC_TELEGRAM_BOT_USERNAME || "openscouter_jobs_bot"}?start=${userId || ""}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    onClick={startTelegramPoll}
                    className="inline-flex items-center justify-center gap-2 w-full h-10 px-4 rounded-lg bg-[#2AABEE] text-white text-sm font-medium hover:bg-[#229ED9] transition-colors"
                  >
                    <ExternalLinkIcon className="h-4 w-4" />
                    Try again — Open Telegram
                  </a>
                </div>
              ) : (
                <>
                  <a
                    href={`https://t.me/${process.env.NEXT_PUBLIC_TELEGRAM_BOT_USERNAME || "openscouter_jobs_bot"}?start=${userId || ""}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    onClick={startTelegramPoll}
                    className="inline-flex items-center justify-center gap-2 w-full h-10 px-4 rounded-lg bg-[#2AABEE] text-white text-sm font-medium hover:bg-[#229ED9] transition-colors"
                  >
                    <ExternalLinkIcon className="h-4 w-4" />
                    Open Telegram to connect
                  </a>
                  <p className="text-xs text-muted-foreground text-center">
                    Telegram is required to receive job offers.
                  </p>
                </>
              )}
            </div>

            <div className="space-y-2">
              <label htmlFor="availability" className="text-sm font-medium text-muted-foreground">
                Hours per week: {availability}
              </label>
              <input id="availability" type="range" min={1} max={20} value={availability} onChange={(e) => setAvailability(parseInt(e.target.value))} className="w-full accent-primary" />
              <div className="flex justify-between text-xs text-muted-foreground">
                <span>1 hr</span>
                <span>Most testers do 2-5 hours</span>
                <span>20 hrs</span>
              </div>
            </div>
          </div>
        )}

        {/* Tab 2: Your Brain */}
        {activeTab === "brain" && (
          <div className="space-y-4" role="tabpanel" id="panel-brain" aria-labelledby="tab-brain">
            <div className="space-y-2">
              <p className="text-sm font-medium text-muted-foreground">Select all that apply</p>
              <p className="text-xs text-muted-foreground">
                No diagnosis or proof needed. This helps us match you with relevant tests. Your selections are never shared with clients.
              </p>
              <div className="grid grid-cols-2 gap-2">
                {ND_OPTIONS.map((option) => (
                  <button
                    key={option.id}
                    type="button"
                    aria-pressed={selectedNdCards.includes(option.id)}
                    onClick={() => toggleNdCard(option.id)}
                    className={`px-3 py-2.5 text-left rounded-lg border transition-colors ${
                      selectedNdCards.includes(option.id) ? "border-primary bg-primary/10 text-primary" : "border-border text-muted-foreground hover:border-primary/50"
                    }`}
                  >
                    <span className="text-sm font-medium">{option.label}</span>
                  </button>
                ))}
              </div>
            </div>
            <div className="space-y-2">
              <label htmlFor="selfDescription" className="text-sm font-medium text-muted-foreground">
                Anything else you want companies to know? (optional)
              </label>
              <Textarea id="selfDescription" placeholder="How you experience the web..." value={selfDescription} onChange={(e) => setSelfDescription(e.target.value.slice(0, 300))} rows={3} />
              <p className="text-xs text-muted-foreground text-right">{selfDescription.length}/300</p>
            </div>
            <div className="space-y-2">
              <p className="text-sm font-medium text-muted-foreground">Diagnostic status (optional, never shown to clients)</p>
              <div className="space-y-1.5">
                {DIAGNOSTIC_STATUSES.map((status) => (
                  <button
                    key={status}
                    type="button"
                    aria-pressed={diagnosticStatus === status}
                    onClick={() => setDiagnosticStatus(diagnosticStatus === status ? "" : status)}
                    className={`w-full px-3 py-2 text-sm text-left rounded-lg border transition-colors ${
                      diagnosticStatus === status ? "border-primary bg-primary/10 text-primary" : "border-border text-muted-foreground hover:border-primary/50"
                    }`}
                  >
                    {status}
                  </button>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* Tab 3: Your Preferences */}
        {activeTab === "preferences" && (
          <div className="space-y-5" role="tabpanel" id="panel-preferences" aria-labelledby="tab-preferences">
            <div className="space-y-2">
              <p className="text-sm font-medium text-muted-foreground">Font Size</p>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                {FONT_SIZE_OPTIONS.map((size) => (
                  <button
                    key={size}
                    type="button"
                    aria-pressed={fontSizePref === size}
                    onClick={() => setFontSizePref(size)}
                    className={`py-2 text-sm rounded-lg border transition-colors ${
                      fontSizePref === size ? "border-primary bg-primary/10 text-primary" : "border-border text-muted-foreground hover:border-primary/50"
                    }`}
                  >
                    {size}
                  </button>
                ))}
              </div>
              <p className="text-muted-foreground mt-1 transition-all" style={{ fontSize: fontSizePref === "Small" ? "12px" : fontSizePref === "Large" ? "18px" : fontSizePref === "Extra Large" ? "22px" : "14px" }}>
                This is how your text will look.
              </p>
            </div>
            <div className="space-y-2">
              <p className="text-sm font-medium text-muted-foreground">Colour Theme</p>
              <div className="flex gap-2">
                {THEME_OPTIONS.map((theme) => (
                  <button key={theme} type="button" aria-pressed={themePref === theme} onClick={() => setThemePref(theme)} className={`flex-1 py-2 text-sm rounded-lg border transition-colors ${themePref === theme ? "border-primary bg-primary/10 text-primary" : "border-border text-muted-foreground hover:border-primary/50"}`}>
                    {theme}
                  </button>
                ))}
              </div>
            </div>
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium">Reduce animations</p>
                <p className="text-xs text-muted-foreground">Less visual motion</p>
              </div>
              <button type="button" role="switch" aria-checked={reduceAnimations} onClick={() => setReduceAnimations(!reduceAnimations)} className={`relative h-6 w-11 rounded-full transition-colors ${reduceAnimations ? "bg-primary" : "bg-border"}`}>
                <span className={`absolute top-0.5 left-0.5 h-5 w-5 rounded-full bg-white transition-transform ${reduceAnimations ? "translate-x-5" : ""}`} />
              </button>
            </div>
            <div className="space-y-2">
              <p className="text-sm font-medium text-muted-foreground">Notifications</p>
              <div className="space-y-2">
                <label className="flex items-center gap-2 cursor-pointer">
                  <input type="checkbox" checked={notifEmail} onChange={(e) => setNotifEmail(e.target.checked)} className="h-5 w-5 rounded border-input accent-primary" />
                  <span className="text-sm text-muted-foreground">Email me when new tests match my profile</span>
                </label>
                <label className="flex items-center gap-2 cursor-pointer">
                  <input type="checkbox" checked={notifInApp} onChange={(e) => setNotifInApp(e.target.checked)} className="h-5 w-5 rounded border-input accent-primary" />
                  <span className="text-sm text-muted-foreground">In-app notifications only</span>
                </label>
                <label className="flex items-center gap-2 cursor-pointer">
                  <input type="checkbox" checked={notifSms} onChange={(e) => setNotifSms(e.target.checked)} className="h-5 w-5 rounded border-input accent-primary" />
                  <span className="text-sm text-muted-foreground">SMS (UK only)</span>
                </label>
              </div>
            </div>
          </div>
        )}

        {/* Actions */}
        <div className="space-y-3">
          <Button className="w-full" onClick={handleTesterSubmit} disabled={loading || !hasMinimumProfile || !telegramConnected}>
            {loading ? "Setting up..." : "Save and go to dashboard"}
          </Button>
          {!hasMinimumProfile && (
            <p className="text-xs text-center text-muted-foreground">
              Select at least one neurodivergent identity in the &quot;Your Brain&quot; tab to continue.
            </p>
          )}
          {hasMinimumProfile && !telegramConnected && (
            <p className="text-xs text-center text-muted-foreground">
              Connect Telegram in the &quot;About You&quot; tab to continue — this is how you&apos;ll receive job offers.
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
