"use client";

import { useState, useCallback } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { ProgressSteps } from "@/components/ui/progress-steps";
import { MOCK_ND_PROFILES, FOCUS_AREAS, MOCK_TESTS } from "@/lib/mock-data";
import { cn, formatCurrency } from "@/lib/utils";
import {
  ChevronUp,
  ChevronDown,
  ArrowLeft,
  ArrowRight,
  Save,
  Check,
  Send,
  Settings2,
} from "lucide-react";
import type { NdCategory } from "@/types/database";

const WIZARD_STEPS = ["Describe Flow", "Tester Requirements", "Set Priorities", "Review"];

const AGE_RANGES = ["18-24", "25-34", "35-44", "45-54", "55-64", "65+"];
const ASSISTIVE_TECH_OPTIONS = [
  { id: "screen_reader", label: "Screen reader" },
  { id: "magnifier", label: "Screen magnifier" },
  { id: "voice_control", label: "Voice control" },
  { id: "switch_device", label: "Switch device" },
  { id: "braille_display", label: "Braille display" },
  { id: "eye_tracker", label: "Eye tracker" },
];

// Mock saved journeys derived from existing test data
const MOCK_JOURNEYS = MOCK_TESTS.filter((t) => t.status === "complete" || t.status === "analysis").map((t) => ({
  id: t.id,
  title: t.title,
  url: t.target_url,
  description: t.description,
  successCriteria: t.success_criteria,
  instructions: t.tasks.map((task, i) => `${i + 1}. ${task.title}: ${task.description}`).join("\n"),
}));

interface FormState {
  title: string;
  url: string;
  description: string;
  instructions: string;
  successCriteria: string;
  hasCredentials: boolean;
  credUsername: string;
  credPassword: string;
  // Demographics — simple vs advanced
  advancedMode: boolean;
  maxTesters: number;
  selectedProfiles: NdCategory[];
  selectedAgeRanges: string[];
  selectedAssistiveTech: string[];
  focusAreaOrder: string[];
}

function getTesterCountColor(count: number): "success" | "warning" | "destructive" {
  if (count > 5) return "success";
  if (count >= 2) return "warning";
  return "destructive";
}

export default function NewTestPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const currentStep = Number(searchParams.get("step") || "1");
  const [submitting, setSubmitting] = useState(false);

  const [form, setForm] = useState<FormState>({
    title: "",
    url: "",
    description: "",
    instructions: "",
    successCriteria: "",
    hasCredentials: false,
    credUsername: "",
    credPassword: "",
    advancedMode: false,
    maxTesters: 5,
    selectedProfiles: [],
    selectedAgeRanges: [],
    selectedAssistiveTech: [],
    focusAreaOrder: FOCUS_AREAS.map((f) => f.id),
  });

  const setStep = useCallback(
    (step: number) => {
      router.push(`/tests/new?step=${step}`);
    },
    [router]
  );

  const updateField = <K extends keyof FormState>(key: K, value: FormState[K]) => {
    setForm((prev) => ({ ...prev, [key]: value }));
  };

  const toggleProfile = (category: NdCategory) => {
    setForm((prev) => ({
      ...prev,
      selectedProfiles: prev.selectedProfiles.includes(category)
        ? prev.selectedProfiles.filter((c) => c !== category)
        : [...prev.selectedProfiles, category],
    }));
  };

  const toggleAgeRange = (range: string) => {
    setForm((prev) => ({
      ...prev,
      selectedAgeRanges: prev.selectedAgeRanges.includes(range)
        ? prev.selectedAgeRanges.filter((r) => r !== range)
        : [...prev.selectedAgeRanges, range],
    }));
  };

  const toggleAssistiveTech = (tech: string) => {
    setForm((prev) => ({
      ...prev,
      selectedAssistiveTech: prev.selectedAssistiveTech.includes(tech)
        ? prev.selectedAssistiveTech.filter((t) => t !== tech)
        : [...prev.selectedAssistiveTech, tech],
    }));
  };

  const moveFocusArea = (index: number, direction: "up" | "down") => {
    setForm((prev) => {
      const newOrder = [...prev.focusAreaOrder];
      const swapIdx = direction === "up" ? index - 1 : index + 1;
      if (swapIdx < 0 || swapIdx >= newOrder.length) return prev;
      [newOrder[index], newOrder[swapIdx]] = [newOrder[swapIdx], newOrder[index]];
      return { ...prev, focusAreaOrder: newOrder };
    });
  };

  const loadJourney = (journeyId: string) => {
    const journey = MOCK_JOURNEYS.find((j) => j.id === journeyId);
    if (!journey) return;
    setForm((prev) => ({
      ...prev,
      title: journey.title,
      url: journey.url,
      description: journey.description,
      successCriteria: journey.successCriteria,
      instructions: journey.instructions,
    }));
  };

  const totalCost = form.maxTesters * 2500;

  const handleSubmit = async () => {
    setSubmitting(true);
    try {
      // Parse instructions into tasks
      const taskLines = form.instructions
        .split("\n")
        .map((line) => line.trim())
        .filter(Boolean);
      const tasks = taskLines.map((line, i) => ({
        id: `task-${i + 1}`,
        title: line.replace(/^\d+\.\s*/, "").split(":")[0]?.trim() || line,
        description: line.replace(/^\d+\.\s*/, "").split(":").slice(1).join(":").trim() || line,
        order: i + 1,
      }));

      const body: Record<string, unknown> = {
        title: form.title,
        description: form.description,
        target_url: form.url,
        tasks,
        max_testers: form.maxTesters,
        pay_per_session: 2500,
      };

      if (form.advancedMode) {
        body.required_nd_categories = form.selectedProfiles;
        body.target_demographics = {
          nd_categories: form.selectedProfiles.length > 0 ? form.selectedProfiles : undefined,
          age_ranges: form.selectedAgeRanges.length > 0 ? form.selectedAgeRanges : undefined,
          assistive_tech: form.selectedAssistiveTech.length > 0 ? form.selectedAssistiveTech : undefined,
        };
      }

      const res = await fetch("/api/jobs", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });

      if (!res.ok) {
        const data = await res.json();
        alert(data.error || "Failed to create job");
        return;
      }

      router.push("/tests");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-3xl space-y-6">
      {/* Header */}
      <div>
        <h2 className="text-b2b-h2">Commission New Test</h2>
        <p className="text-sm text-muted-foreground mt-1">
          Set up an accessibility test in 4 easy steps
        </p>
      </div>

      {/* Progress steps */}
      <ProgressSteps steps={WIZARD_STEPS} currentStep={currentStep} />

      {/* Step content */}
      <div className="mt-6">
        {currentStep === 1 && (
          <StepDescribeFlow
            form={form}
            updateField={updateField}
            loadJourney={loadJourney}
          />
        )}
        {currentStep === 2 && (
          <StepTesterRequirements
            form={form}
            updateField={updateField}
            toggleProfile={toggleProfile}
            toggleAgeRange={toggleAgeRange}
            toggleAssistiveTech={toggleAssistiveTech}
          />
        )}
        {currentStep === 3 && (
          <StepSetPriorities
            form={form}
            moveFocusArea={moveFocusArea}
          />
        )}
        {currentStep === 4 && (
          <StepReview
            form={form}
            totalCost={totalCost}
            onSubmit={handleSubmit}
            submitting={submitting}
          />
        )}
      </div>

      {/* Navigation */}
      <div className="flex items-center justify-between pt-4 border-t border-border">
        <div>
          {currentStep > 1 && (
            <Button variant="outline" onClick={() => setStep(currentStep - 1)}>
              <ArrowLeft className="h-4 w-4 mr-2" />
              Back
            </Button>
          )}
        </div>
        <div className="flex items-center gap-2">
          <Button variant="ghost" onClick={() => alert("Draft saved!")}>
            <Save className="h-4 w-4 mr-2" />
            Save draft
          </Button>
          {currentStep < 4 ? (
            <Button onClick={() => setStep(currentStep + 1)}>
              Next
              <ArrowRight className="h-4 w-4 ml-2" />
            </Button>
          ) : (
            <Button onClick={handleSubmit} disabled={submitting}>
              <Send className="h-4 w-4 mr-2" />
              {submitting ? "Submitting..." : "Submit Test Request"}
            </Button>
          )}
        </div>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/*  Step 1: Describe Flow                                             */
/* ------------------------------------------------------------------ */
function StepDescribeFlow({
  form,
  updateField,
  loadJourney,
}: {
  form: FormState;
  updateField: <K extends keyof FormState>(key: K, value: FormState[K]) => void;
  loadJourney: (id: string) => void;
}) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Describe the Flow</CardTitle>
      </CardHeader>
      <CardContent className="space-y-5">
        {/* Journey selector */}
        {MOCK_JOURNEYS.length > 0 && (
          <div>
            <label htmlFor="journey-selector" className="text-sm font-medium text-foreground mb-1.5 block">
              Load from saved journey
            </label>
            <select
              id="journey-selector"
              className="flex h-10 w-full rounded-lg border border-input bg-card px-3 py-2 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              defaultValue=""
              onChange={(e) => {
                if (e.target.value) loadJourney(e.target.value);
              }}
            >
              <option value="">Select a journey...</option>
              {MOCK_JOURNEYS.map((j) => (
                <option key={j.id} value={j.id}>
                  {j.title}
                </option>
              ))}
            </select>
          </div>
        )}

        {/* Title */}
        <div>
          <label htmlFor="test-title" className="text-sm font-medium text-foreground mb-1.5 block">
            Title
          </label>
          <Input
            id="test-title"
            placeholder="e.g. Checkout flow for mobile banking app"
            value={form.title}
            onChange={(e) => updateField("title", e.target.value)}
          />
        </div>

        {/* URL */}
        <div>
          <label htmlFor="test-url" className="text-sm font-medium text-foreground mb-1.5 block">
            URL to test
          </label>
          <Input
            id="test-url"
            type="url"
            placeholder="https://example.com/checkout"
            value={form.url}
            onChange={(e) => updateField("url", e.target.value)}
          />
        </div>

        {/* Description */}
        <div>
          <label htmlFor="test-description" className="text-sm font-medium text-foreground mb-1.5 block">
            Description
          </label>
          <Textarea
            id="test-description"
            placeholder="Describe the user flow you want tested..."
            value={form.description}
            onChange={(e) => updateField("description", e.target.value)}
          />
        </div>

        {/* Instructions */}
        <div>
          <label htmlFor="test-instructions" className="text-sm font-medium text-foreground mb-1.5 block">
            Step-by-step tester instructions
          </label>
          <Textarea
            id="test-instructions"
            rows={6}
            placeholder={
              "1. Navigate to the homepage\n2. Click 'Sign Up' in the top-right corner\n3. Fill in the registration form\n4. Verify your email address\n5. Complete the onboarding flow\n6. Confirm you reach the dashboard"
            }
            value={form.instructions}
            onChange={(e) => updateField("instructions", e.target.value)}
          />
        </div>

        {/* Success criteria */}
        <div>
          <label htmlFor="test-criteria" className="text-sm font-medium text-foreground mb-1.5 block">
            Success criteria
          </label>
          <Textarea
            id="test-criteria"
            placeholder="How do you define a successful test completion?"
            value={form.successCriteria}
            onChange={(e) => updateField("successCriteria", e.target.value)}
          />
        </div>

        {/* Credentials toggle */}
        <div className="space-y-3">
          <label className="flex items-center gap-2 cursor-pointer">
            <input
              type="checkbox"
              className="h-4 w-4 rounded border-input accent-primary"
              checked={form.hasCredentials}
              onChange={(e) => updateField("hasCredentials", e.target.checked)}
            />
            <span className="text-sm font-medium text-foreground">
              Provide test credentials
            </span>
          </label>
          {form.hasCredentials && (
            <div className="grid grid-cols-2 gap-3 pl-6">
              <div>
                <label htmlFor="cred-username" className="text-sm font-medium text-foreground mb-1.5 block">
                  Username
                </label>
                <Input
                  id="cred-username"
                  placeholder="test@demo.com"
                  value={form.credUsername}
                  onChange={(e) => updateField("credUsername", e.target.value)}
                />
              </div>
              <div>
                <label htmlFor="cred-password" className="text-sm font-medium text-foreground mb-1.5 block">
                  Password
                </label>
                <Input
                  id="cred-password"
                  type="password"
                  placeholder="demo123"
                  value={form.credPassword}
                  onChange={(e) => updateField("credPassword", e.target.value)}
                />
              </div>
            </div>
          )}
        </div>
      </CardContent>
    </Card>
  );
}

/* ------------------------------------------------------------------ */
/*  Step 2: Tester Requirements                                       */
/* ------------------------------------------------------------------ */
function StepTesterRequirements({
  form,
  updateField,
  toggleProfile,
  toggleAgeRange,
  toggleAssistiveTech,
}: {
  form: FormState;
  updateField: <K extends keyof FormState>(key: K, value: FormState[K]) => void;
  toggleProfile: (category: NdCategory) => void;
  toggleAgeRange: (range: string) => void;
  toggleAssistiveTech: (tech: string) => void;
}) {
  return (
    <div className="space-y-5">
      {/* Tester count */}
      <Card>
        <CardContent className="p-5">
          <div className="flex items-center justify-between">
            <div>
              <label htmlFor="tester-count" className="text-sm font-medium text-foreground">
                Number of testers
              </label>
              <p className="text-xs text-muted-foreground mt-0.5">
                How many testers should complete this journey
              </p>
            </div>
            <Input
              id="tester-count"
              type="number"
              min={1}
              max={20}
              className="w-20 text-center"
              value={form.maxTesters}
              onChange={(e) =>
                updateField("maxTesters", Math.max(1, parseInt(e.target.value) || 1))
              }
            />
          </div>
        </CardContent>
      </Card>

      {/* Advanced Filters — collapsible card */}
      <Card>
        <button
          type="button"
          onClick={() => updateField("advancedMode", !form.advancedMode)}
          className="w-full flex items-center justify-between p-5 text-left"
        >
          <div className="flex items-center gap-3">
            <Settings2 className="h-5 w-5 text-primary shrink-0" />
            <div>
              <p className="text-sm font-semibold">Advanced Filters</p>
              <p className="text-xs text-muted-foreground">
                Narrow down by ND profiles, age ranges, and assistive tech
              </p>
            </div>
          </div>
          <ChevronDown
            className={cn(
              "h-4 w-4 text-muted-foreground transition-transform",
              form.advancedMode && "rotate-180"
            )}
          />
        </button>

        {form.advancedMode && (
          <CardContent className="pt-0 space-y-6">
            <div className="border-t border-border" />

            {/* ND Categories */}
            <div>
              <p className="text-sm font-medium mb-3">ND Profiles</p>
              <div className="grid grid-cols-2 gap-3">
                {MOCK_ND_PROFILES.map((profile) => {
                  const isSelected = form.selectedProfiles.includes(profile.category);
                  return (
                    <button
                      key={profile.category}
                      type="button"
                      aria-pressed={isSelected}
                      onClick={() => toggleProfile(profile.category)}
                      className={cn(
                        "flex flex-col items-start gap-2 rounded-lg border p-4 text-left transition-colors hover:bg-muted/50",
                        isSelected
                          ? "border-primary bg-primary/5"
                          : "border-border"
                      )}
                    >
                      <div className="flex items-center justify-between w-full">
                        <span className="text-sm font-semibold">{profile.label}</span>
                        <Badge variant={getTesterCountColor(profile.testerCount)}>
                          {profile.testerCount} available
                        </Badge>
                      </div>
                      <p className="text-xs text-muted-foreground">
                        {profile.description}
                      </p>
                      {isSelected && (
                        <div className="flex items-center gap-1 text-xs text-primary font-medium">
                          <Check className="h-3 w-3" />
                          Selected
                        </div>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Age Ranges */}
            <div>
              <p className="text-sm font-medium mb-2">Age Ranges</p>
              <p className="text-xs text-muted-foreground mb-3">
                Leave unselected to include all ages
              </p>
              <div className="flex flex-wrap gap-2">
                {AGE_RANGES.map((range) => {
                  const isSelected = form.selectedAgeRanges.includes(range);
                  return (
                    <button
                      key={range}
                      type="button"
                      aria-pressed={isSelected}
                      onClick={() => toggleAgeRange(range)}
                      className={cn(
                        "rounded-full border px-4 py-1.5 text-sm transition-colors",
                        isSelected
                          ? "border-primary bg-primary/10 text-primary font-medium"
                          : "border-border hover:bg-muted/50"
                      )}
                    >
                      {range}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Assistive Tech */}
            <div>
              <p className="text-sm font-medium mb-2">Assistive Technology</p>
              <p className="text-xs text-muted-foreground mb-3">
                Filter by testers who use specific assistive technology
              </p>
              <div className="grid grid-cols-2 gap-2">
                {ASSISTIVE_TECH_OPTIONS.map((tech) => {
                  const isSelected = form.selectedAssistiveTech.includes(tech.id);
                  return (
                    <label
                      key={tech.id}
                      className={cn(
                        "flex items-center gap-2 rounded-lg border p-3 cursor-pointer transition-colors",
                        isSelected
                          ? "border-primary bg-primary/5"
                          : "border-border hover:bg-muted/50"
                      )}
                    >
                      <input
                        type="checkbox"
                        className="h-4 w-4 rounded border-input accent-primary"
                        checked={isSelected}
                        onChange={() => toggleAssistiveTech(tech.id)}
                      />
                      <span className="text-sm">{tech.label}</span>
                    </label>
                  );
                })}
              </div>
            </div>
          </CardContent>
        )}
      </Card>

      {/* Summary */}
      <p className="text-sm text-muted-foreground text-center">
        {form.maxTesters} tester{form.maxTesters !== 1 ? "s" : ""}
        {form.advancedMode && form.selectedProfiles.length > 0 && (
          <> / {form.selectedProfiles.length} ND profile{form.selectedProfiles.length !== 1 ? "s" : ""}</>
        )}
        {form.advancedMode && form.selectedAgeRanges.length > 0 && (
          <> / {form.selectedAgeRanges.length} age range{form.selectedAgeRanges.length !== 1 ? "s" : ""}</>
        )}
        {form.advancedMode && form.selectedAssistiveTech.length > 0 && (
          <> / {form.selectedAssistiveTech.length} assistive tech</>
        )}
      </p>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/*  Step 3: Set Priorities                                            */
/* ------------------------------------------------------------------ */
function StepSetPriorities({
  form,
  moveFocusArea,
}: {
  form: FormState;
  moveFocusArea: (index: number, direction: "up" | "down") => void;
}) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Set Focus Area Priorities</CardTitle>
      </CardHeader>
      <CardContent>
        <p className="text-sm text-muted-foreground mb-4">
          Drag or use arrows to reorder. Top items get the most focus during testing.
        </p>
        <div className="space-y-2">
          {form.focusAreaOrder.map((areaId, i) => {
            const area = FOCUS_AREAS.find((f) => f.id === areaId);
            if (!area) return null;

            return (
              <div
                key={areaId}
                className="flex items-center gap-3 rounded-lg border border-border p-3 bg-card"
              >
                <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md bg-primary/10 text-xs font-bold text-primary">
                  {i + 1}
                </span>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium">{area.label}</p>
                  <p className="text-xs text-muted-foreground">{area.description}</p>
                </div>
                <div className="flex flex-col gap-0.5">
                  <button
                    type="button"
                    disabled={i === 0}
                    onClick={() => moveFocusArea(i, "up")}
                    aria-label={`Move ${area.label} up in priority`}
                    className="flex h-11 w-11 items-center justify-center rounded hover:bg-muted disabled:opacity-30 disabled:cursor-not-allowed"
                  >
                    <ChevronUp className="h-4 w-4" aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    disabled={i === form.focusAreaOrder.length - 1}
                    onClick={() => moveFocusArea(i, "down")}
                    aria-label={`Move ${area.label} down in priority`}
                    className="flex h-11 w-11 items-center justify-center rounded hover:bg-muted disabled:opacity-30 disabled:cursor-not-allowed"
                  >
                    <ChevronDown className="h-4 w-4" aria-hidden="true" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </CardContent>
    </Card>
  );
}

/* ------------------------------------------------------------------ */
/*  Step 4: Review                                                    */
/* ------------------------------------------------------------------ */
function StepReview({
  form,
  totalCost,
  onSubmit,
  submitting,
}: {
  form: FormState;
  totalCost: number;
  onSubmit: () => void;
  submitting: boolean;
}) {
  const orderedFocusLabels = form.focusAreaOrder
    .map((id) => FOCUS_AREAS.find((f) => f.id === id)?.label)
    .filter(Boolean);

  return (
    <div className="space-y-5">
      <Card>
        <CardHeader>
          <CardTitle>Review Your Test</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          {/* Flow details */}
          <div className="space-y-3">
            <div>
              <p className="text-xs text-muted-foreground uppercase font-medium">Title</p>
              <p className="text-sm font-medium mt-0.5">{form.title || "Not set"}</p>
            </div>
            <div>
              <p className="text-xs text-muted-foreground uppercase font-medium">URL</p>
              <p className="text-sm mt-0.5 text-primary">{form.url || "Not set"}</p>
            </div>
            <div>
              <p className="text-xs text-muted-foreground uppercase font-medium">Description</p>
              <p className="text-sm mt-0.5">{form.description || "Not set"}</p>
            </div>
            <div>
              <p className="text-xs text-muted-foreground uppercase font-medium">Instructions</p>
              <p className="text-sm mt-0.5 whitespace-pre-line">{form.instructions || "Not set"}</p>
            </div>
            <div>
              <p className="text-xs text-muted-foreground uppercase font-medium">Success criteria</p>
              <p className="text-sm mt-0.5">{form.successCriteria || "Not set"}</p>
            </div>
            {form.hasCredentials && (
              <div>
                <p className="text-xs text-muted-foreground uppercase font-medium">Credentials</p>
                <p className="text-sm mt-0.5">{form.credUsername} / ********</p>
              </div>
            )}
          </div>

          {/* Divider */}
          <div className="border-t border-border" />

          {/* Tester Requirements */}
          <div>
            <p className="text-xs text-muted-foreground uppercase font-medium mb-2">Tester Requirements</p>
            <p className="text-sm font-medium">
              {form.maxTesters} tester{form.maxTesters !== 1 ? "s" : ""}
            </p>
            {form.advancedMode && (form.selectedProfiles.length > 0 || form.selectedAgeRanges.length > 0 || form.selectedAssistiveTech.length > 0) && (
              <div className="space-y-2 mt-2">
                {form.selectedProfiles.length > 0 && (
                  <div className="flex flex-wrap gap-1.5">
                    {form.selectedProfiles.map((cat) => {
                      const label = MOCK_ND_PROFILES.find((p) => p.category === cat)?.label;
                      return (
                        <Badge key={cat} variant="default">
                          {label}
                        </Badge>
                      );
                    })}
                  </div>
                )}
                {form.selectedAgeRanges.length > 0 && (
                  <p className="text-sm text-muted-foreground">
                    Age: {form.selectedAgeRanges.join(", ")}
                  </p>
                )}
                {form.selectedAssistiveTech.length > 0 && (
                  <p className="text-sm text-muted-foreground">
                    Assistive tech: {form.selectedAssistiveTech
                      .map((id) => ASSISTIVE_TECH_OPTIONS.find((t) => t.id === id)?.label)
                      .filter(Boolean)
                      .join(", ")}
                  </p>
                )}
              </div>
            )}
          </div>

          {/* Divider */}
          <div className="border-t border-border" />

          {/* Priority order */}
          <div>
            <p className="text-xs text-muted-foreground uppercase font-medium mb-2">Focus Area Priority</p>
            <ol className="space-y-1">
              {orderedFocusLabels.map((label, i) => (
                <li key={label} className="flex items-center gap-2 text-sm">
                  <span className="text-xs font-bold text-primary">{i + 1}.</span>
                  {label}
                </li>
              ))}
            </ol>
          </div>
        </CardContent>
      </Card>

      {/* Cost estimate */}
      <Card>
        <CardContent className="p-5">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium">Cost estimate</p>
              <p className="text-xs text-muted-foreground mt-0.5">
                {form.maxTesters} tester{form.maxTesters !== 1 ? "s" : ""}
                {" "}&times; {formatCurrency(2500)} per session
              </p>
            </div>
            <p className="text-2xl font-bold text-primary">
              {formatCurrency(totalCost)}
            </p>
          </div>
          <div className="flex items-center justify-between mt-3 pt-3 border-t border-border">
            <p className="text-sm font-medium">Estimated turnaround</p>
            <p className="text-sm font-semibold">5-7 working days</p>
          </div>
        </CardContent>
      </Card>

      {/* Submit */}
      <div className="flex justify-end">
        <Button onClick={onSubmit} size="lg" disabled={submitting}>
          <Send className="h-4 w-4 mr-2" />
          {submitting ? "Submitting..." : "Submit Test Request"}
        </Button>
      </div>
    </div>
  );
}
