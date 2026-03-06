"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { CheckCircle2 } from "lucide-react";

const EMOJI_SCALE = [
  { value: 1, label: "Frustrated", emoji: "\uD83D\uDE23" },
  { value: 2, label: "Difficult", emoji: "\uD83D\uDE15" },
  { value: 3, label: "Neutral", emoji: "\uD83D\uDE10" },
  { value: 4, label: "Good", emoji: "\uD83D\uDE42" },
  { value: 5, label: "Great", emoji: "\uD83D\uDE04" },
];

export default function PostTestFeedbackPage() {
  const router = useRouter();

  const [currentQuestion, setCurrentQuestion] = useState(1);
  const [experience, setExperience] = useState<number | null>(null);
  const [flags, setFlags] = useState("");
  const [wouldRepeat, setWouldRepeat] = useState<boolean | null>(null);
  const [completed, setCompleted] = useState(false);

  // Mock earnings data
  const earningsFromTest = 25;
  const totalEarnings = 475;

  function handleNext() {
    if (currentQuestion < 3) {
      setCurrentQuestion(currentQuestion + 1);
    } else {
      setCompleted(true);
    }
  }

  function handleSkip() {
    setCompleted(true);
  }

  if (completed) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background px-4">
        <div className="w-full max-w-sm space-y-6 text-center">
          <div className="flex justify-center">
            <CheckCircle2 className="h-16 w-16 text-primary" />
          </div>
          <div className="space-y-2">
            <h1 className="text-lg font-semibold">Test complete. Nice work.</h1>
            <p className="text-sm text-muted-foreground">
              Payment is processing — usually arrives within 3 working days.
            </p>
          </div>
          <div className="bg-card border border-border rounded-lg px-4 py-4 space-y-1">
            <p className="text-2xl font-semibold text-primary">
              &pound;{earningsFromTest}
            </p>
            <p className="text-sm text-muted-foreground">
              earned from this test
            </p>
            <p className="text-xs text-muted-foreground mt-2">
              Your total earnings: &pound;{totalEarnings}
            </p>
          </div>
          <Button className="w-full" onClick={() => router.push("/dashboard")}>
            Back to dashboard
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4">
      <div className="w-full max-w-sm space-y-6">
        {/* Progress dots */}
        <div className="flex items-center justify-center gap-2" role="group" aria-label={`Question ${currentQuestion} of 3`}>
          {[1, 2, 3].map((q) => (
            <div
              key={q}
              className={`h-2 w-2 rounded-full transition-colors ${
                q === currentQuestion ? "bg-primary" : q < currentQuestion ? "bg-primary/40" : "bg-border"
              }`}
              aria-hidden="true"
            />
          ))}
          <span className="sr-only">Question {currentQuestion} of 3</span>
        </div>

        {/* Q1: Experience rating */}
        {currentQuestion === 1 && (
          <div className="space-y-4">
            <h2 className="text-lg font-semibold text-center">
              How was that experience?
            </h2>
            <div className="flex justify-center gap-3">
              {EMOJI_SCALE.map((item) => (
                <button
                  key={item.value}
                  type="button"
                  onClick={() => setExperience(item.value)}
                  aria-pressed={experience === item.value}
                  aria-label={item.label}
                  className={`flex flex-col items-center gap-1 p-3 rounded-lg border transition-colors ${
                    experience === item.value
                      ? "border-primary bg-primary/10"
                      : "border-border hover:border-primary/50"
                  }`}
                >
                  <span className="text-2xl">{item.emoji}</span>
                  <span className="text-[10px] text-muted-foreground">{item.label}</span>
                </button>
              ))}
            </div>
            <Button className="w-full" onClick={handleNext} disabled={experience === null}>
              Next
            </Button>
          </div>
        )}

        {/* Q2: Flags */}
        {currentQuestion === 2 && (
          <div className="space-y-4">
            <label htmlFor="feedback-flags" className="block text-lg font-semibold text-center">
              Anything you want to flag?
            </label>
            <Textarea
              id="feedback-flags"
              placeholder="Optional — anything we should know about this test..."
              value={flags}
              onChange={(e) => setFlags(e.target.value)}
              rows={4}
            />
            <Button className="w-full" onClick={handleNext}>
              Next
            </Button>
          </div>
        )}

        {/* Q3: Would repeat */}
        {currentQuestion === 3 && (
          <div className="space-y-4">
            <h2 className="text-lg font-semibold text-center">
              Would you do this test again?
            </h2>
            <div className="flex gap-3">
              <button
                type="button"
                onClick={() => setWouldRepeat(true)}
                aria-pressed={wouldRepeat === true}
                className={`flex-1 py-3 text-sm font-medium rounded-lg border transition-colors ${
                  wouldRepeat === true
                    ? "border-primary bg-primary/10 text-primary"
                    : "border-border text-muted-foreground hover:border-primary/50"
                }`}
              >
                Yes
              </button>
              <button
                type="button"
                onClick={() => setWouldRepeat(false)}
                aria-pressed={wouldRepeat === false}
                className={`flex-1 py-3 text-sm font-medium rounded-lg border transition-colors ${
                  wouldRepeat === false
                    ? "border-primary bg-primary/10 text-primary"
                    : "border-border text-muted-foreground hover:border-primary/50"
                }`}
              >
                No
              </button>
            </div>
            <Button className="w-full" onClick={handleNext} disabled={wouldRepeat === null}>
              Done
            </Button>
          </div>
        )}

        {/* Skip feedback */}
        <button
          type="button"
          onClick={handleSkip}
          className="w-full text-sm text-muted-foreground hover:text-foreground transition-colors text-center"
        >
          Skip feedback
        </button>
      </div>
    </div>
  );
}
