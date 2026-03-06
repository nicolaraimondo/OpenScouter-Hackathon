"use client";

import Link from "next/link";
import { Button } from "@/components/ui/button";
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
          Built by and for neurodivergent people
        </div>

        <h1 className="text-h1 md:text-hero font-heading text-white">
          Get Paid to Test Websites — Your Brain Is the Superpower
        </h1>

        <p className="mt-4 text-body-lg text-white/70 max-w-prose">
          You already navigate the web differently. That skill is exactly what
          companies need — and they&apos;ll pay you for it. Earn money on your
          own schedule while making the web more accessible for everyone.
        </p>

        <div className="mt-8 flex flex-wrap gap-4">
          <Link href="/register?role=tester">
            <Button
              size="lg"
              className="bg-teal hover:bg-teal/90 text-white gap-2"
            >
              Join as a Tester
              <ArrowRight className="h-4 w-4" />
            </Button>
          </Link>
        </div>

        {/* Trust bar */}
        <div className="mt-10 flex flex-wrap items-center gap-x-6 gap-y-3 text-white/40 text-sm">
          <span className="flex items-center gap-1.5">
            <CreditCard className="h-4 w-4" />
            Payments via Stripe
          </span>
          <span className="flex items-center gap-1.5">
            <Shield className="h-4 w-4" />
            Data encrypted & anonymised
          </span>
          <span className="flex items-center gap-1.5">
            <Clock className="h-4 w-4" />
            5-minute signup
          </span>
        </div>
      </div>
    </section>
  );
}
