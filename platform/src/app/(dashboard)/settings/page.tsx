"use client";

import { useState, useEffect, useCallback } from "react";
import { createClient } from "@/lib/supabase/client";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Loader2, ExternalLink as ExternalLinkIcon, Check } from "lucide-react";
import { useTelegramPoll } from "@/hooks/use-telegram-poll";
import { humanize } from "@/lib/utils";
import type { Profile, TesterProfile } from "@/types/database";

const ND_OPTIONS = [
  { id: "adhd-i", label: "ADHD — Inattentive" },
  { id: "adhd-h", label: "ADHD — Hyperactive" },
  { id: "adhd-c", label: "ADHD — Combined" },
  { id: "dyslexia", label: "Dyslexia" },
  { id: "dyscalculia", label: "Dyscalculia" },
  { id: "autism", label: "Autism" },
  { id: "dyspraxia", label: "Dyspraxia" },
  { id: "tourette", label: "Tourette's" },
  { id: "other", label: "Other" },
];

const DEVICE_OPTIONS = ["Desktop", "Laptop", "Tablet", "Phone"];
const COUNTRY_LIST = [
  "United Kingdom", "United States", "Canada", "Australia", "Germany",
  "France", "Netherlands", "Ireland", "India", "Other",
];
const DIAGNOSTIC_STATUSES = [
  "Formally diagnosed", "Self-identified", "Awaiting assessment", "Prefer not to say",
];
const FONT_SIZE_OPTIONS = ["Small", "Default", "Large", "Extra Large"];
const THEME_OPTIONS = ["Light", "Dark", "High contrast"];

export default function SettingsPage() {
  const supabase = createClient();
  const [profile, setProfile] = useState<Profile | null>(null);
  const [testerProfile, setTesterProfile] = useState<TesterProfile | null>(null);
  const [isTester, setIsTester] = useState(false);
  const [activeTab, setActiveTab] = useState<"about" | "brain" | "preferences">("about");

  // Profile fields
  const [fullName, setFullName] = useState("");
  const [saving, setSaving] = useState(false);

  // Tester: About You
  const [displayName, setDisplayName] = useState("");
  const [country, setCountry] = useState("");
  const [devices, setDevices] = useState<string[]>([]);
  const [availability, setAvailability] = useState(3);

  // Tester: Your Brain
  const [selectedNdCards, setSelectedNdCards] = useState<string[]>([]);
  const [selfDescription, setSelfDescription] = useState("");
  const [diagnosticStatus, setDiagnosticStatus] = useState("");

  // Tester: Preferences
  const [fontSizePref, setFontSizePref] = useState("Default");
  const [themePref, setThemePref] = useState("Dark");
  const [reduceAnimations, setReduceAnimations] = useState(true);
  const [notifEmail, setNotifEmail] = useState(true);
  const [notifInApp, setNotifInApp] = useState(true);
  const [notifSms, setNotifSms] = useState(false);

  // Telegram
  const [userId, setUserId] = useState<string | null>(null);
  const [telegramInitial, setTelegramInitial] = useState(false);
  const { isConnected: telegramConnected, isPolling: telegramPolling, hasTimedOut: telegramTimedOut, startPolling: startTelegramPoll } = useTelegramPoll({ userId, initialConnected: telegramInitial });

  // Save feedback
  const [saveStatus, setSaveStatus] = useState<"idle" | "saved" | "error">("idle");

  const showSaved = useCallback(() => {
    setSaveStatus("saved");
    const timer = setTimeout(() => setSaveStatus("idle"), 2500);
    return () => clearTimeout(timer);
  }, []);

  // Danger zone
  const [deleteConfirm, setDeleteConfirm] = useState("");

  useEffect(() => {
    async function loadProfile() {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;

      setUserId(user.id);
      const role = user.user_metadata?.role;
      setIsTester(role === "tester");

      const [{ data: p }, { data: tp }] = await Promise.all([
        supabase.from("profiles").select("*").eq("id", user.id).single(),
        supabase.from("tester_profiles").select("*").eq("user_id", user.id).single(),
      ]);

      if (p) {
        setProfile(p as Profile);
        setFullName(p.full_name);
        setDisplayName(p.full_name);
      }
      if (tp) {
        setTesterProfile(tp as TesterProfile);
        setDevices(tp.device_preferences ?? []);
        setSelfDescription(tp.bio ?? "");
        setTelegramInitial(!!tp.telegram_chat_id);
      }
    }
    loadProfile();
  }, [supabase]);

  function toggleDevice(device: string) {
    setDevices((prev) => prev.includes(device) ? prev.filter((d) => d !== device) : [...prev, device]);
  }

  function toggleNdCard(id: string) {
    setSelectedNdCards((prev) => prev.includes(id) ? prev.filter((c) => c !== id) : [...prev, id]);
  }

  async function handleSave() {
    if (!profile) return;
    setSaving(true);
    const { error } = await supabase
      .from("profiles")
      .update({ full_name: fullName, updated_at: new Date().toISOString() })
      .eq("id", profile.id);
    setSaving(false);
    if (error) {
      setSaveStatus("error");
      setTimeout(() => setSaveStatus("idle"), 3000);
    } else {
      showSaved();
    }
  }

  async function handleSignOut() {
    await supabase.auth.signOut();
    window.location.href = "/login";
  }

  // Client settings — simple view
  if (!isTester) {
    return (
      <div className="max-w-2xl space-y-6">
        <h2 className="text-lg font-semibold">Settings</h2>
        <Card>
          <CardHeader><CardTitle>Profile</CardTitle></CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              <label htmlFor="client-full-name" className="text-sm font-medium text-muted-foreground">Full Name</label>
              <Input id="client-full-name" value={fullName} onChange={(e) => setFullName(e.target.value)} />
            </div>
            <div className="space-y-2">
              <label htmlFor="client-email" className="text-sm font-medium text-muted-foreground">Email</label>
              <Input id="client-email" value={profile?.email ?? ""} disabled />
            </div>
            <div className="flex items-center gap-2">
              <span className="text-sm font-medium text-muted-foreground">Role</span>
              <Badge>{profile?.role}</Badge>
            </div>
            <div className="flex items-center gap-3">
              <Button onClick={handleSave} disabled={saving}>{saving ? "Saving..." : "Save changes"}</Button>
              {saveStatus === "saved" && (
                <span className="flex items-center gap-1 text-sm text-green-500 animate-in fade-in duration-200" role="status">
                  <Check className="h-4 w-4" />
                  Saved
                </span>
              )}
              {saveStatus === "error" && (
                <span className="text-sm text-destructive" role="alert">Save failed — try again</span>
              )}
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader><CardTitle>Account</CardTitle></CardHeader>
          <CardContent><Button variant="destructive" onClick={handleSignOut}>Sign out</Button></CardContent>
        </Card>
      </div>
    );
  }

  // Tester settings — 3-tab layout
  const tabs = [
    { id: "about" as const, label: "About You" },
    { id: "brain" as const, label: "Your Brain" },
    { id: "preferences" as const, label: "Your Preferences" },
  ];

  return (
    <div className="max-w-2xl space-y-6">
      <h2 className="text-lg font-semibold">Settings</h2>

      {/* Tab navigation */}
      <div className="flex gap-1 bg-muted/50 p-1 rounded-lg overflow-x-auto">
        {tabs.map((tab) => (
          <button
            key={tab.id}
            type="button"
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
        <Card>
          <CardContent className="space-y-4 pt-6">
            <div className="space-y-2">
              <label htmlFor="tester-display-name" className="text-sm font-medium text-muted-foreground">Display Name</label>
              <Input id="tester-display-name" value={displayName} onChange={(e) => setDisplayName(e.target.value)} placeholder="How you appear to clients" />
            </div>
            <div className="space-y-2">
              <label htmlFor="tester-email" className="text-sm font-medium text-muted-foreground">Email</label>
              <Input id="tester-email" value={profile?.email ?? ""} disabled />
            </div>
            <div className="space-y-2">
              <label htmlFor="tester-country" className="text-sm font-medium text-muted-foreground">Country</label>
              <Select id="tester-country" value={country} onChange={(e) => setCountry(e.target.value)}>
                <option value="">Select country</option>
                {COUNTRY_LIST.map((c) => <option key={c} value={c}>{c}</option>)}
              </Select>
            </div>
            <div className="space-y-2">
              <p className="text-sm font-medium text-muted-foreground">Devices Available</p>
              <div className="grid grid-cols-2 gap-2">
                {DEVICE_OPTIONS.map((device) => (
                  <button key={device} type="button" onClick={() => toggleDevice(device)} className={`px-3 py-2 text-sm text-left rounded-lg border transition-colors ${devices.includes(device) ? "border-primary bg-primary/10 text-primary" : "border-border text-muted-foreground hover:border-primary/50"}`}>
                    {device}
                  </button>
                ))}
              </div>
            </div>
            <div className="space-y-2">
              <label className="text-sm font-medium text-muted-foreground">Hours per week: {availability}</label>
              <input type="range" min={1} max={20} value={availability} onChange={(e) => setAvailability(parseInt(e.target.value))} className="w-full accent-primary" />
            </div>

            {/* Telegram connection */}
            <div className="space-y-3 rounded-lg border border-primary/30 bg-primary/5 p-4">
              <div className="flex items-center gap-2">
                <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="text-primary"><path d="M7.9 20A9 9 0 1 0 4 16.1L2 22Z"/></svg>
                <p className="text-sm font-medium">Telegram</p>
              </div>
              <p className="text-sm text-muted-foreground">
                We send job offers and test links to your Telegram. This is how you&apos;ll accept and start testing jobs.
              </p>
              {telegramConnected ? (
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2 rounded-lg bg-green-500/10 border border-green-500/30 px-3 py-2">
                    <span className="text-green-500 text-sm">✓</span>
                    <p className="text-sm text-green-500">Telegram connected</p>
                  </div>
                  <a
                    href={`https://t.me/${process.env.NEXT_PUBLIC_TELEGRAM_BOT_USERNAME || "openscouter_jobs_bot"}?start=${userId || ""}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-xs text-muted-foreground hover:text-foreground underline"
                  >
                    Reconnect
                  </a>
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
              )}
            </div>

            <div className="flex items-center gap-3">
              <Button onClick={handleSave} disabled={saving}>{saving ? "Saving..." : "Save changes"}</Button>
              {saveStatus === "saved" && (
                <span className="flex items-center gap-1 text-sm text-green-500 animate-in fade-in duration-200" role="status">
                  <Check className="h-4 w-4" />
                  Saved
                </span>
              )}
              {saveStatus === "error" && (
                <span className="text-sm text-destructive" role="alert">Save failed — try again</span>
              )}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Tab 2: Your Brain */}
      {activeTab === "brain" && (
        <Card>
          <CardContent className="space-y-4 pt-6">
            {testerProfile && (
              <div>
                <p className="text-sm font-medium text-muted-foreground mb-2">Current categories</p>
                <div className="flex flex-wrap gap-1 mb-4">
                  {testerProfile.nd_categories?.map((cat: string) => (
                    <Badge key={cat} variant="outline">{humanize(cat)}</Badge>
                  ))}
                </div>
              </div>
            )}
            <div className="space-y-2">
              <p className="text-sm font-medium text-muted-foreground">Update your ND identity</p>
              <div className="grid grid-cols-2 gap-2">
                {ND_OPTIONS.map((option) => (
                  <button key={option.id} type="button" onClick={() => toggleNdCard(option.id)} className={`px-3 py-2.5 text-left rounded-lg border transition-colors ${selectedNdCards.includes(option.id) ? "border-primary bg-primary/10 text-primary" : "border-border text-muted-foreground hover:border-primary/50"}`}>
                    <span className="text-sm font-medium">{option.label}</span>
                  </button>
                ))}
              </div>
            </div>
            <div className="space-y-2">
              <label htmlFor="tester-self-description" className="text-sm font-medium text-muted-foreground">Self-description (optional)</label>
              <Textarea id="tester-self-description" value={selfDescription} onChange={(e) => setSelfDescription(e.target.value.slice(0, 300))} rows={3} placeholder="How you experience the web..." />
              <p className="text-xs text-muted-foreground text-right">{selfDescription.length}/300</p>
            </div>
            <div className="space-y-2">
              <p className="text-sm font-medium text-muted-foreground">Diagnostic status (never shown to clients)</p>
              <div className="space-y-1.5">
                {DIAGNOSTIC_STATUSES.map((status) => (
                  <button key={status} type="button" onClick={() => setDiagnosticStatus(diagnosticStatus === status ? "" : status)} className={`w-full px-3 py-2 text-sm text-left rounded-lg border transition-colors ${diagnosticStatus === status ? "border-primary bg-primary/10 text-primary" : "border-border text-muted-foreground hover:border-primary/50"}`}>
                    {status}
                  </button>
                ))}
              </div>
            </div>
            <div className="flex items-center gap-3">
              <Button onClick={handleSave} disabled={saving}>{saving ? "Saving..." : "Save changes"}</Button>
              {saveStatus === "saved" && (
                <span className="flex items-center gap-1 text-sm text-green-500 animate-in fade-in duration-200" role="status">
                  <Check className="h-4 w-4" />
                  Saved
                </span>
              )}
              {saveStatus === "error" && (
                <span className="text-sm text-destructive" role="alert">Save failed — try again</span>
              )}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Tab 3: Your Preferences */}
      {activeTab === "preferences" && (
        <Card>
          <CardContent className="space-y-5 pt-6">
            <div className="space-y-2">
              <p className="text-sm font-medium text-muted-foreground">Font Size</p>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                {FONT_SIZE_OPTIONS.map((size) => (
                  <button key={size} type="button" onClick={() => setFontSizePref(size)} className={`py-2 text-sm rounded-lg border transition-colors ${fontSizePref === size ? "border-primary bg-primary/10 text-primary" : "border-border text-muted-foreground hover:border-primary/50"}`}>
                    {size}
                  </button>
                ))}
              </div>
              <p className="text-muted-foreground mt-1" style={{ fontSize: fontSizePref === "Small" ? "12px" : fontSizePref === "Large" ? "18px" : fontSizePref === "Extra Large" ? "22px" : "14px" }}>
                Preview: This is how your text will look.
              </p>
            </div>
            <div className="space-y-2">
              <p className="text-sm font-medium text-muted-foreground">Colour Theme</p>
              <div className="flex gap-2">
                {THEME_OPTIONS.map((theme) => (
                  <button key={theme} type="button" onClick={() => setThemePref(theme)} className={`flex-1 py-2 text-sm rounded-lg border transition-colors ${themePref === theme ? "border-primary bg-primary/10 text-primary" : "border-border text-muted-foreground hover:border-primary/50"}`}>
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
                  <span className="text-sm text-muted-foreground">Email when new tests match</span>
                </label>
                <label className="flex items-center gap-2 cursor-pointer">
                  <input type="checkbox" checked={notifInApp} onChange={(e) => setNotifInApp(e.target.checked)} className="h-5 w-5 rounded border-input accent-primary" />
                  <span className="text-sm text-muted-foreground">In-app notifications</span>
                </label>
                <label className="flex items-center gap-2 cursor-pointer">
                  <input type="checkbox" checked={notifSms} onChange={(e) => setNotifSms(e.target.checked)} className="h-5 w-5 rounded border-input accent-primary" />
                  <span className="text-sm text-muted-foreground">SMS (UK only)</span>
                </label>
              </div>
            </div>
            <div className="flex items-center gap-3">
              <Button onClick={handleSave} disabled={saving}>{saving ? "Saving..." : "Save changes"}</Button>
              {saveStatus === "saved" && (
                <span className="flex items-center gap-1 text-sm text-green-500 animate-in fade-in duration-200" role="status">
                  <Check className="h-4 w-4" />
                  Saved
                </span>
              )}
              {saveStatus === "error" && (
                <span className="text-sm text-destructive" role="alert">Save failed — try again</span>
              )}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Danger zone */}
      <Card className="border-destructive/30">
        <CardHeader>
          <CardTitle className="text-destructive">Danger Zone</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-3">
            <Button variant="outline" onClick={() => alert("GDPR export initiated (placeholder)")}>
              Download my data
            </Button>
          </div>
          <div className="border-t border-border pt-4 space-y-3">
            <p className="text-sm text-muted-foreground">
              Type <strong>DELETE</strong> to permanently delete your account. This cannot be undone.
            </p>
            <Input
              value={deleteConfirm}
              onChange={(e) => setDeleteConfirm(e.target.value)}
              placeholder="Type DELETE to confirm"
            />
            <Button
              variant="destructive"
              disabled={deleteConfirm !== "DELETE"}
              onClick={() => alert("Account deletion (placeholder)")}
            >
              Delete account
            </Button>
          </div>
          <div className="border-t border-border pt-4">
            <Button variant="ghost" className="text-destructive" onClick={handleSignOut}>
              Sign out
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
