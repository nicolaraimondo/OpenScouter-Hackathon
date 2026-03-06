"use client";

import { useInView } from "@/hooks/use-in-view";
import { Upload, Users, Brain, FileCheck } from "lucide-react";

const steps = [
  {
    icon: Upload,
    title: "Tell us what to test",
    description:
      "Upload your URL and describe the user journeys you care about. No 6-week procurement cycle \u2014 most teams start testing within 48 hours.",
  },
  {
    icon: Users,
    title: "Real neurodivergent testers evaluate",
    description:
      "Not general users who click around \u2014 people who experience accessibility barriers every day. Matched to your product and user journeys.",
    hasInfinityBadge: true,
  },
  {
    icon: Brain,
    title: "Smart analysis maps to WCAG",
    description:
      "Every issue is automatically tagged to WCAG 2.2 criteria and ranked by severity. You\u2019ll know what to fix first and why it matters.",
  },
  {
    icon: FileCheck,
    title: "Get a report your team can act on",
    description:
      "Executive summary, prioritised issues, video evidence, and fix recommendations \u2014 not a 90-page PDF that sits in a drawer.",
  },
];

export function HowItWorks() {
  const { ref, isInView } = useInView(0.1);

  return (
    <section
      id="how-it-works"
      ref={ref}
      className="px-6 py-section md:px-12 bg-off-white"
    >
      <div className="max-w-content mx-auto">
        {/* Heading */}
        <div className="text-center max-w-prose mx-auto mb-16">
          <h2 className="text-h2 md:text-h1 font-heading text-foreground">
            Here&apos;s what changes when you stop guessing
          </h2>
        </div>

        {/* Desktop: Horizontal timeline */}
        <div className="hidden md:block">
          {/* Timeline line */}
          <div className="relative">
            <div className="absolute top-6 left-[12.5%] right-[12.5%] h-0.5 bg-light-grey">
              <div
                className="h-full bg-gradient-to-r from-teal to-teal transition-all duration-1000 ease-out"
                style={{ width: isInView ? "100%" : "0%" }}
              />
            </div>

            <div className="grid grid-cols-4 gap-6">
              {steps.map((step, i) => (
                <div
                  key={step.title}
                  className={`text-center transition-all duration-700 ${
                    isInView
                      ? "opacity-100 translate-y-0"
                      : "opacity-0 translate-y-4"
                  }`}
                  style={{ transitionDelay: `${i * 250}ms` }}
                >
                  {/* Circle */}
                  <div className="relative flex justify-center mb-6">
                    <div className="w-12 h-12 rounded-full bg-teal flex items-center justify-center text-white font-bold text-sm z-10 shadow-md">
                      {i + 1}
                    </div>
                    {step.hasInfinityBadge && (
                      <span
                        className="absolute -top-1 -right-1 text-xs rainbow-infinity z-20"
                        aria-hidden="true"
                      >
                        ∞
                      </span>
                    )}
                  </div>

                  {/* Icon */}
                  <div className="flex justify-center mb-3">
                    <step.icon className="h-6 w-6 text-teal" />
                  </div>

                  {/* Content */}
                  <h3 className="text-base font-semibold font-heading text-foreground mb-2">
                    {step.title}
                  </h3>
                  <p className="text-sm text-medium-grey leading-relaxed">
                    {step.description}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Mobile: Vertical timeline */}
        <div className="md:hidden space-y-0">
          {steps.map((step, i) => (
            <div
              key={step.title}
              className={`flex gap-4 transition-all duration-700 ${
                isInView
                  ? "opacity-100 translate-y-0"
                  : "opacity-0 translate-y-4"
              }`}
              style={{ transitionDelay: `${i * 200}ms` }}
            >
              {/* Left: line + circle */}
              <div className="flex flex-col items-center">
                <div className="w-10 h-10 rounded-full bg-teal flex items-center justify-center text-white font-bold text-sm shrink-0 shadow-md">
                  {i + 1}
                </div>
                {i < steps.length - 1 && (
                  <div className="w-0.5 flex-1 bg-gradient-to-b from-teal to-light-grey my-2" />
                )}
              </div>

              {/* Right: content */}
              <div className="pb-8">
                <div className="flex items-center gap-2 mb-1">
                  <step.icon className="h-5 w-5 text-teal" />
                  <h3 className="text-base font-semibold font-heading text-foreground">
                    {step.title}
                  </h3>
                </div>
                <p className="text-sm text-medium-grey leading-relaxed">
                  {step.description}
                </p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
