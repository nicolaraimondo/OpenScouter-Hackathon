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
} from "lucide-react";
import type { NdCategory } from "@/types/database";

const WIZARD_STEPS = ["Describe Flow", "Select Profiles", "Set Priorities", "Review"];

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
  selectedProfiles: NdCategory[];
  testersPerProfile: number;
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

  const [form, setForm] = useState<FormState>({
    title: "",
    url: "",
    description: "",
    instructions: "",
    successCriteria: "",
    hasCredentials: false,
    credUsername: "",
    credPassword: "",
    selectedProfiles: [],
    testersPerProfile: 3,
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

  const totalCost = form.selectedProfiles.length * form.testersPerProfile * 2500;
  const totalTesters = form.selectedProfiles.length * form.testersPerProfile;

  const handleSubmit = () => {
    alert("Test submitted!");
    router.push("/tests");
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
          <StepSelectProfiles
            form={form}
            updateField={updateField}
            toggleProfile={toggleProfile}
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
            totalTesters={totalTesters}
            onSubmit={handleSubmit}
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
            <Button onClick={handleSubmit}>
              <Send className="h-4 w-4 mr-2" />
              Submit Test Request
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
            <label className="text-sm font-medium text-foreground mb-1.5 block">
              Load from saved journey
            </label>
            <select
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
          <label className="text-sm font-medium text-foreground mb-1.5 block">
            Title
          </label>
          <Input
            placeholder="e.g. Checkout flow for mobile banking app"
            value={form.title}
            onChange={(e) => updateField("title", e.target.value)}
          />
        </div>

        {/* URL */}
        <div>
          <label className="text-sm font-medium text-foreground mb-1.5 block">
            URL to test
          </label>
          <Input
            type="url"
            placeholder="https://example.com/checkout"
            value={form.url}
            onChange={(e) => updateField("url", e.target.value)}
          />
        </div>

        {/* Description */}
        <div>
          <label className="text-sm font-medium text-foreground mb-1.5 block">
            Description
          </label>
          <Textarea
            placeholder="Describe the user flow you want tested..."
            value={form.description}
            onChange={(e) => updateField("description", e.target.value)}
          />
        </div>

        {/* Instructions */}
        <div>
          <label className="text-sm font-medium text-foreground mb-1.5 block">
            Step-by-step tester instructions
          </label>
          <Textarea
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
          <label className="text-sm font-medium text-foreground mb-1.5 block">
            Success criteria
          </label>
          <Textarea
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
                <label className="text-sm font-medium text-foreground mb-1.5 block">
                  Username
                </label>
                <Input
                  placeholder="test@demo.com"
                  value={form.credUsername}
                  onChange={(e) => updateField("credUsername", e.target.value)}
                />
              </div>
              <div>
                <label className="text-sm font-medium text-foreground mb-1.5 block">
                  Password
                </label>
                <Input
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
/*  Step 2: Select Profiles                                           */
/* ------------------------------------------------------------------ */
function StepSelectProfiles({
  form,
  updateField,
  toggleProfile,
}: {
  form: FormState;
  updateField: <K extends keyof FormState>(key: K, value: FormState[K]) => void;
  toggleProfile: (category: NdCategory) => void;
}) {
  return (
    <div className="space-y-5">
      <Card>
        <CardHeader>
          <CardTitle>Select ND Profiles</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-2 gap-3">
            {MOCK_ND_PROFILES.map((profile) => {
              const isSelected = form.selectedProfiles.includes(profile.category);
              return (
                <button
                  key={profile.category}
                  type="button"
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
                      {profile.testerCount} testers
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
        </CardContent>
      </Card>

      <Card>
        <CardContent className="p-5">
          <div className="flex items-center justify-between">
            <div>
              <label className="text-sm font-medium text-foreground">
                Testers per profile
              </label>
              <p className="text-xs text-muted-foreground mt-0.5">
                How many testers for each selected ND category
              </p>
            </div>
            <Input
              type="number"
              min={1}
              max={10}
              className="w-20 text-center"
              value={form.testersPerProfile}
              onChange={(e) =>
                updateField("testersPerProfile", Math.max(1, parseInt(e.target.value) || 1))
              }
            />
          </div>
        </CardContent>
      </Card>

      {form.selectedProfiles.length > 0 && (
        <p className="text-sm text-muted-foreground text-center">
          {form.selectedProfiles.length} profile{form.selectedProfiles.length !== 1 ? "s" : ""} selected
          {" "}= {form.selectedProfiles.length * form.testersPerProfile} total testers
        </p>
      )}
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
                    className="flex h-6 w-6 items-center justify-center rounded hover:bg-muted disabled:opacity-30 disabled:cursor-not-allowed"
                  >
                    <ChevronUp className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    disabled={i === form.focusAreaOrder.length - 1}
                    onClick={() => moveFocusArea(i, "down")}
                    className="flex h-6 w-6 items-center justify-center rounded hover:bg-muted disabled:opacity-30 disabled:cursor-not-allowed"
                  >
                    <ChevronDown className="h-4 w-4" />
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
  totalTesters,
  onSubmit,
}: {
  form: FormState;
  totalCost: number;
  totalTesters: number;
  onSubmit: () => void;
}) {
  const selectedProfileLabels = form.selectedProfiles
    .map((cat) => MOCK_ND_PROFILES.find((p) => p.category === cat)?.label)
    .filter(Boolean);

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

          {/* Profiles */}
          <div>
            <p className="text-xs text-muted-foreground uppercase font-medium mb-2">ND Profiles</p>
            <div className="flex flex-wrap gap-1.5">
              {selectedProfileLabels.length > 0 ? (
                selectedProfileLabels.map((label) => (
                  <Badge key={label} variant="default">
                    {label}
                  </Badge>
                ))
              ) : (
                <span className="text-sm text-muted-foreground">None selected</span>
              )}
            </div>
            <p className="text-xs text-muted-foreground mt-1.5">
              {form.testersPerProfile} tester{form.testersPerProfile !== 1 ? "s" : ""} per profile
              {" "}= {totalTesters} total testers
            </p>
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
                {form.selectedProfiles.length} profile{form.selectedProfiles.length !== 1 ? "s" : ""}
                {" "}&times; {form.testersPerProfile} tester{form.testersPerProfile !== 1 ? "s" : ""}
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
        <Button onClick={onSubmit} size="lg">
          <Send className="h-4 w-4 mr-2" />
          Submit Test Request
        </Button>
      </div>
    </div>
  );
}
