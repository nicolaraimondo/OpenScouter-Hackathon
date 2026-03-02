"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { Button } from "@/components/ui/button";
import type { NdCategory } from "@/types/database";

const ND_OPTIONS: { value: NdCategory; label: string }[] = [
  { value: "adhd", label: "ADHD" },
  { value: "autism", label: "Autism / ASD" },
  { value: "dyslexia", label: "Dyslexia" },
  { value: "dyspraxia", label: "Dyspraxia / DCD" },
  { value: "dyscalculia", label: "Dyscalculia" },
  { value: "dysgraphia", label: "Dysgraphia" },
  { value: "tourette", label: "Tourette Syndrome" },
  { value: "ocd", label: "OCD" },
  { value: "anxiety", label: "Anxiety Disorder" },
  { value: "bipolar", label: "Bipolar Disorder" },
  { value: "epilepsy", label: "Epilepsy" },
  { value: "down_syndrome", label: "Down Syndrome" },
  { value: "other", label: "Other" },
];

const ASSISTIVE_TECH_OPTIONS = [
  "Screen reader (NVDA/JAWS/VoiceOver)",
  "Screen magnifier",
  "Switch device",
  "Eye tracking",
  "Voice control (Dragon)",
  "Alternative keyboard",
  "Touch device only",
  "None",
];

const AGE_RANGES = ["18-24", "25-34", "35-44", "45-54", "55-64", "65+"];

export default function OnboardingPage() {
  const router = useRouter();
  const supabase = createClient();
  const [step, setStep] = useState(1);
  const [loading, setLoading] = useState(false);

  // Form state
  const [ndCategories, setNdCategories] = useState<NdCategory[]>([]);
  const [bio, setBio] = useState("");
  const [ageRange, setAgeRange] = useState("");
  const [assistiveTech, setAssistiveTech] = useState<string[]>([]);
  const [devices] = useState<string[]>([]);

  function toggleNd(category: NdCategory) {
    setNdCategories((prev) =>
      prev.includes(category)
        ? prev.filter((c) => c !== category)
        : [...prev, category]
    );
  }

  function toggleTech(tech: string) {
    setAssistiveTech((prev) =>
      prev.includes(tech) ? prev.filter((t) => t !== tech) : [...prev, tech]
    );
  }

  async function handleSubmit() {
    setLoading(true);
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) return;

    const { error } = await supabase.from("tester_profiles").insert({
      user_id: user.id,
      nd_categories: ndCategories,
      bio: bio || null,
      age_range: ageRange || null,
      assistive_tech: assistiveTech,
      device_preferences: devices,
      onboarding_completed: true,
    });

    if (error) {
      console.error("Onboarding error:", error);
      setLoading(false);
      return;
    }

    router.push("/dashboard");
    router.refresh();
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-background">
      <div className="w-full max-w-lg space-y-6 p-6">
        {/* Progress */}
        <div className="flex items-center gap-2">
          {[1, 2, 3].map((s) => (
            <div
              key={s}
              className={`h-1 flex-1 transition-colors ${
                s <= step ? "bg-primary" : "bg-border"
              }`}
            />
          ))}
        </div>

        <div className="space-y-1">
          <h1 className="font-mono text-lg font-semibold tracking-wider">
            {step === 1 && "ABOUT YOU"}
            {step === 2 && "YOUR EXPERIENCE"}
            {step === 3 && "ALMOST DONE"}
          </h1>
          <p className="text-sm text-muted-foreground">
            {step === 1 && "Help us match you with the right testing opportunities"}
            {step === 2 && "Tell us about how you interact with technology"}
            {step === 3 && "A few more details and you're ready"}
          </p>
        </div>

        {/* Step 1: ND Categories */}
        {step === 1 && (
          <div className="space-y-4">
            <p className="text-xs font-mono uppercase tracking-wider text-muted-foreground">
              Select all that apply (optional)
            </p>
            <div className="grid grid-cols-2 gap-2">
              {ND_OPTIONS.map((option) => (
                <button
                  key={option.value}
                  type="button"
                  onClick={() => toggleNd(option.value)}
                  className={`px-3 py-2 text-sm text-left border transition-colors ${
                    ndCategories.includes(option.value)
                      ? "border-primary bg-primary/10 text-primary"
                      : "border-border text-muted-foreground hover:border-primary/50"
                  }`}
                >
                  {option.label}
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Step 2: Assistive Tech */}
        {step === 2 && (
          <div className="space-y-6">
            <div className="space-y-3">
              <p className="text-xs font-mono uppercase tracking-wider text-muted-foreground">
                Assistive technology you use
              </p>
              <div className="space-y-2">
                {ASSISTIVE_TECH_OPTIONS.map((tech) => (
                  <button
                    key={tech}
                    type="button"
                    onClick={() => toggleTech(tech)}
                    className={`w-full px-3 py-2 text-sm text-left border transition-colors ${
                      assistiveTech.includes(tech)
                        ? "border-primary bg-primary/10 text-primary"
                        : "border-border text-muted-foreground hover:border-primary/50"
                    }`}
                  >
                    {tech}
                  </button>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* Step 3: Bio & Age */}
        {step === 3 && (
          <div className="space-y-4">
            <div className="space-y-2">
              <label htmlFor="ageRange" className="text-xs font-mono uppercase tracking-wider text-muted-foreground">
                Age Range
              </label>
              <div className="flex flex-wrap gap-2">
                {AGE_RANGES.map((range) => (
                  <button
                    key={range}
                    type="button"
                    onClick={() => setAgeRange(range)}
                    className={`px-3 py-1.5 text-sm border transition-colors ${
                      ageRange === range
                        ? "border-primary bg-primary/10 text-primary"
                        : "border-border text-muted-foreground hover:border-primary/50"
                    }`}
                  >
                    {range}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-2">
              <label htmlFor="bio" className="text-xs font-mono uppercase tracking-wider text-muted-foreground">
                Short bio (optional)
              </label>
              <textarea
                id="bio"
                value={bio}
                onChange={(e) => setBio(e.target.value)}
                placeholder="Tell us a bit about yourself and your testing experience..."
                rows={3}
                className="flex w-full border border-input bg-transparent px-3 py-2 text-sm placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              />
            </div>
          </div>
        )}

        {/* Navigation */}
        <div className="flex gap-3">
          {step > 1 && (
            <Button variant="outline" onClick={() => setStep(step - 1)}>
              Back
            </Button>
          )}
          {step < 3 ? (
            <Button className="flex-1" onClick={() => setStep(step + 1)}>
              Continue
            </Button>
          ) : (
            <Button className="flex-1" onClick={handleSubmit} disabled={loading}>
              {loading ? "Setting up..." : "Start testing"}
            </Button>
          )}
        </div>
      </div>
    </div>
  );
}
