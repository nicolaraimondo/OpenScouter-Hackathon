"use client";

import Link from "next/link";
import { Button } from "@/components/ui/button";
import { useInView } from "@/hooks/use-in-view";
import { AlertTriangle, Building2, Users, Scale } from "lucide-react";

const compliancePoints = [
  {
    icon: Building2,
    text: "Covers e-commerce, banking, transport, and public services",
  },
  {
    icon: Users,
    text: "Applies to companies of all sizes operating in EU markets",
  },
  {
    icon: Scale,
    text: "Penalties vary by member state \u2014 including fines and market restrictions",
  },
];

export function EAAUrgency() {
  const { ref, isInView } = useInView(0.1);

  return (
    <section
      ref={ref}
      className="px-6 py-section md:px-12"
      style={{ backgroundColor: "#FFF0ED" }}
    >
      <div className="max-w-content mx-auto text-center">
        <div
          className={`transition-all duration-700 ${
            isInView ? "opacity-100 translate-y-0" : "opacity-0 translate-y-4"
          }`}
        >
          <div className="flex justify-center mb-4">
            <AlertTriangle className="h-8 w-8 text-coral" />
          </div>

          <h2 className="text-h2 md:text-h1 font-heading text-foreground max-w-prose mx-auto">
            The European Accessibility Act Takes Effect June 2025
          </h2>

          <p className="mt-4 text-body text-medium-grey max-w-prose mx-auto">
            Every company selling digital products or services in the EU must
            comply with accessibility requirements — or face penalties.
            OpenScouter helps you get ahead of enforcement with testing that goes
            beyond automated checkers.
          </p>
        </div>

        <div className="mt-10 grid grid-cols-1 md:grid-cols-3 gap-6 max-w-3xl mx-auto">
          {compliancePoints.map((point, i) => (
            <div
              key={point.text}
              className={`flex flex-col items-center gap-3 p-5 bg-white/60 rounded-lg transition-all duration-700 ${
                isInView
                  ? "opacity-100 translate-y-0"
                  : "opacity-0 translate-y-4"
              }`}
              style={{ transitionDelay: `${i * 150}ms` }}
            >
              <point.icon className="h-6 w-6 text-coral" />
              <p className="text-sm text-foreground text-center">
                {point.text}
              </p>
            </div>
          ))}
        </div>

        <div className="mt-10">
          <Link href="/use-cases/eaa-readiness">
            <Button
              size="lg"
              className="bg-coral hover:bg-coral/90 text-white gap-2"
            >
              Check Your EAA Readiness
            </Button>
          </Link>
        </div>
      </div>
    </section>
  );
}
