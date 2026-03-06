"use client";

import Link from "next/link";
import { buttonVariants } from "@/components/ui/button";
import { useInView } from "@/hooks/use-in-view";
import { AlertTriangle, Building2, Users, Scale } from "lucide-react";

const compliancePoints = [
  {
    icon: Building2,
    text: "75% of top online shops are still non-compliant",
  },
  {
    icon: Scale,
    text: "Fines up to \u20AC3M per member state for non-compliance",
  },
  {
    icon: Users,
    text: "ADA website lawsuits up 37% \u2014 4,600+ filed last year",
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
            Most companies are guessing whether they&apos;re compliant. You
            don&apos;t have to. Test with real neurodivergent users and know
            exactly where you stand before enforcement catches up.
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
          <Link
            href="/use-cases/eaa-readiness"
            className={buttonVariants({ size: "lg", className: "bg-coral hover:bg-coral/90 text-white gap-2" })}
          >
            See where you stand
          </Link>
        </div>
      </div>
    </section>
  );
}
