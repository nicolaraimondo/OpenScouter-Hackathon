import Link from "next/link";
import { Navigation } from "@/components/marketing/navigation";
import { Footer } from "@/components/marketing/footer";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "About | OpenScouter",
  description:
    "OpenScouter connects businesses with neurodivergent testers to find real accessibility issues that automated tools miss.",
};

export default function AboutPage() {
  return (
    <div className="min-h-screen bg-background">
      <Navigation />

      <section className="px-6 pt-32 pb-20 md:px-12 md:pt-40 md:pb-28">
        <div className="max-w-content mx-auto max-w-prose">
          <h1 className="text-h1 font-heading text-foreground mb-8">
            About OpenScouter
          </h1>

          <div className="space-y-6 text-body text-medium-grey leading-relaxed">
            <h2 className="text-h3 font-heading text-foreground mt-10">
              Our Mission
            </h2>
            <p>
              OpenScouter connects businesses with neurodivergent testers to
              find the real accessibility issues that automated scanners miss.
              We believe the people best placed to test digital accessibility
              are those who experience barriers every day.
            </p>

            <h2 className="text-h3 font-heading text-foreground mt-10">
              Why Neurodivergent Testing
            </h2>
            <p>
              Around 15&ndash;20% of people are neurodivergent&mdash;including
              those with ADHD, autism, dyslexia, dyspraxia, and other
              cognitive differences. They navigate the web differently: scanning
              patterns, attention triggers, sensory overload thresholds and
              motor interactions all vary in ways no automated rule can capture.
            </p>
            <p>
              Their lived experience surfaces issues that WCAG checklists alone
              cannot: confusing navigation flows, overwhelming layouts,
              unclear language, and interaction patterns that break under
              real-world use. OpenScouter turns that expertise into structured,
              actionable reports.
            </p>

            <h2 className="text-h3 font-heading text-foreground mt-10">
              How It Works
            </h2>
            <ul className="list-disc pl-6 space-y-2">
              <li>
                <strong>Companies create test jobs</strong> &mdash; define the
                user journey, target audience, and accessibility goals.
              </li>
              <li>
                <strong>Matched testers receive offers</strong> &mdash; via
                Telegram, based on their neurodivergent profile and device
                preferences.
              </li>
              <li>
                <strong>Testers complete sessions</strong> &mdash; using the
                Latch browser extension, which tracks clicks, scrolling,
                navigation, errors, and optional facial expression data.
              </li>
              <li>
                <strong>AI generates reports</strong> &mdash; combining
                behavioural data with tester feedback into clear,
                prioritised accessibility recommendations.
              </li>
            </ul>

            <h2 className="text-h3 font-heading text-foreground mt-10">
              Where We Started
            </h2>
            <p>
              OpenScouter was built at Imperial College London during the UK AI
              Agent Hackathon in March 2026. The project is aligned with the
              UN Sustainable Development Goals:
            </p>
            <ul className="list-disc pl-6 space-y-2">
              <li>
                <strong>SDG 10 &mdash; Reduced Inequalities</strong> &mdash;
                making digital products usable by everyone, regardless of
                cognitive difference.
              </li>
              <li>
                <strong>SDG 8 &mdash; Decent Work</strong> &mdash; creating
                paid, flexible opportunities for neurodivergent people whose
                skills are under-represented in the testing industry.
              </li>
            </ul>

            <h2 className="text-h3 font-heading text-foreground mt-10">
              Get in Touch
            </h2>
            <p>
              Questions, partnership enquiries, or just want to say hello?{" "}
              <Link
                href="/contact"
                className="text-teal underline hover:text-teal/80"
              >
                Contact us
              </Link>
              .
            </p>
          </div>
        </div>
      </section>

      <Footer />
    </div>
  );
}
