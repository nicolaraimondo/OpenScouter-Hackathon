"use client";

import Link from "next/link";
import { Button } from "@/components/ui/button";
import { ArrowRight } from "lucide-react";
import { useInView } from "@/hooks/use-in-view";

const nextSteps = [
  { number: "1", label: "Set up your profile", time: "2 min" },
  { number: "2", label: "Connect Telegram", time: "1 min" },
  { number: "3", label: "Get matched with your first test" },
];

export function TesterCtaBanner() {
  const { ref, isInView } = useInView(0.1);

  return (
    <section
      ref={ref}
      className="relative px-6 py-section md:px-12 bg-deep-navy overflow-hidden"
    >
      {/* Gradient mesh background */}
      <div
        className="absolute bottom-0 left-0 w-[500px] h-[500px] animate-gradient-drift pointer-events-none"
        aria-hidden="true"
        data-decorative="true"
        style={{
          background:
            "radial-gradient(ellipse at center, rgba(0,212,170,0.12) 0%, transparent 60%), radial-gradient(ellipse at 40% 60%, rgba(255,107,107,0.08) 0%, transparent 50%)",
        }}
      />

      <div
        className={`relative z-10 max-w-content mx-auto text-center transition-all duration-700 ${
          isInView ? "opacity-100 translate-y-0" : "opacity-0 translate-y-4"
        }`}
      >
        <h2 className="text-h2 font-heading text-white mb-4">
          Want to try it?
        </h2>
        <p className="text-white/60 mb-8 max-w-xl mx-auto">
          Set up takes 2 minutes. Your first job offer usually arrives within a
          few days. No commitment, no minimum hours.
        </p>

        {/* What happens next micro-timeline */}
        <div className="flex flex-col sm:flex-row items-center justify-center gap-3 sm:gap-6 mb-10">
          {nextSteps.map((step, i) => (
            <div key={step.number} className="flex items-center gap-2">
              <span className="w-6 h-6 rounded-full bg-teal/20 text-teal text-xs font-bold flex items-center justify-center">
                {step.number}
              </span>
              <span className="text-sm text-white/50">
                {step.label}
                {step.time && (
                  <span className="text-white/30"> ({step.time})</span>
                )}
              </span>
              {i < nextSteps.length - 1 && (
                <ArrowRight className="h-3 w-3 text-white/20 hidden sm:block ml-2" />
              )}
            </div>
          ))}
        </div>

        <Link href="/register?role=tester">
          <Button
            size="lg"
            className="bg-teal hover:bg-teal/90 text-white gap-2"
          >
            Create your profile
            <ArrowRight className="h-4 w-4" />
          </Button>
        </Link>

        <p className="mt-6 text-sm text-white/30">
          Have questions?{" "}
          <a
            href="https://t.me/OpenScouterBot"
            target="_blank"
            rel="noopener noreferrer"
            className="text-white/40 hover:text-white underline"
          >
            Message us on Telegram
          </a>
        </p>
      </div>
    </section>
  );
}
