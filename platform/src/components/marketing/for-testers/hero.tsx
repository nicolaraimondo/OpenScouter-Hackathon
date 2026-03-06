"use client";

import Link from "next/link";
import { buttonVariants } from "@/components/ui/button";
import { ArrowRight, Shield, Clock, CreditCard } from "lucide-react";

export function TesterHero() {
  return (
    <section
      id="main-content"
      className="relative bg-deep-navy overflow-hidden px-6 pt-32 pb-20 md:px-12 md:pt-40 md:pb-28"
    >
      {/* Gradient mesh background */}
      <div
        className="absolute top-0 right-0 w-[600px] h-[600px] animate-gradient-drift pointer-events-none"
        aria-hidden="true"
        data-decorative="true"
        style={{
          background:
            "radial-gradient(ellipse at center, rgba(0,212,170,0.15) 0%, transparent 60%), radial-gradient(ellipse at 60% 40%, rgba(255,107,107,0.1) 0%, transparent 50%)",
        }}
      />

      <div className="relative z-10 max-w-content mx-auto max-w-3xl">
        {/* Rainbow infinity badge */}
        <div className="inline-flex items-center gap-2 px-3 py-1.5 mb-6 rounded-full bg-teal/10 border border-teal/20 text-teal text-sm font-medium">
          <span className="rainbow-infinity text-base" aria-hidden="true">
            ∞
          </span>
          Made by a Neurodivergent team
        </div>

        <h1 className="text-h1 md:text-hero font-heading text-white">
          You already know what&apos;s broken on most websites.
          <br />
          Now you can get paid to say it.
        </h1>

        <p className="mt-4 text-body-lg text-white/70 max-w-prose">
          The web wasn&apos;t designed for how your brain works. But your
          feedback can change that. Pick up paid tests when it suits you — no
          schedules, no screening, no minimum hours.
        </p>

        <div className="mt-8 flex flex-wrap gap-4">
          <Link
            href="/register?role=tester"
            className={buttonVariants({ size: "lg", className: "bg-teal hover:bg-teal/90 text-white gap-2" })}
          >
            Join as a Tester
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </div>

        {/* Trust bar */}
        <div className="mt-10 flex flex-wrap items-center gap-x-6 gap-y-3 text-white/40 text-sm">
          <span className="flex items-center gap-1.5">
            <CreditCard className="h-4 w-4" aria-hidden="true" />
            Payments via Stripe
          </span>
          <span className="flex items-center gap-1.5">
            <Shield className="h-4 w-4" aria-hidden="true" />
            Data encrypted & anonymised
          </span>
          <span className="flex items-center gap-1.5">
            <Clock className="h-4 w-4" aria-hidden="true" />
            No screening. No qualifications. Start when you&apos;re ready.
          </span>
        </div>
      </div>
    </section>
  );
}
