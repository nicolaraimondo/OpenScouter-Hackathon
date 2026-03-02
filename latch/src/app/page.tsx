import Link from "next/link";
import { Button } from "@/components/ui/button";
import {
  Eye,
  Users,
  FileText,
  ArrowRight,
  Shield,
} from "lucide-react";

export default function LandingPage() {
  return (
    <div className="min-h-screen bg-background">
      {/* Nav */}
      <nav className="flex items-center justify-between border-b border-border px-6 py-4 md:px-12">
        <div className="flex items-center gap-2.5">
          <div className="flex h-8 w-8 items-center justify-center bg-primary text-primary-foreground font-mono font-bold text-sm">
            OS
          </div>
          <span className="font-mono text-sm font-semibold tracking-wider">
            OPENSCOUTER
          </span>
        </div>
        <div className="flex items-center gap-3">
          <Link href="/login">
            <Button variant="ghost" size="sm">
              Sign in
            </Button>
          </Link>
          <Link href="/register">
            <Button size="sm">Get started</Button>
          </Link>
        </div>
      </nav>

      {/* Hero */}
      <section className="px-6 py-20 md:px-12 md:py-32 max-w-4xl mx-auto text-center">
        <div className="inline-flex items-center gap-2 px-3 py-1 mb-6 border border-primary/25 bg-primary/5 text-primary text-xs font-mono">
          <Shield className="h-3 w-3" />
          SDG 10: Reduced Inequalities
        </div>

        <h1 className="font-mono text-3xl md:text-5xl font-bold tracking-tight leading-tight">
          Accessibility testing
          <br />
          <span className="text-primary">by the people it matters to</span>
        </h1>

        <p className="mt-6 text-lg text-muted-foreground max-w-2xl mx-auto leading-relaxed">
          OpenScouter connects businesses with neurodivergent testers who
          evaluate websites through real-world experience — not automated
          scanners. AI-powered analysis turns every session into actionable
          accessibility insights.
        </p>

        <div className="mt-10 flex items-center justify-center gap-4">
          <Link href="/register">
            <Button size="lg" className="gap-2">
              Start testing
              <ArrowRight className="h-4 w-4" />
            </Button>
          </Link>
          <Link href="/register">
            <Button variant="outline" size="lg">
              I&apos;m a business
            </Button>
          </Link>
        </div>
      </section>

      {/* Features */}
      <section className="border-t border-border px-6 py-20 md:px-12">
        <div className="max-w-5xl mx-auto">
          <h2 className="font-mono text-xs font-semibold uppercase tracking-widest text-muted-foreground text-center mb-12">
            How it works
          </h2>
          <div className="grid grid-cols-1 gap-8 md:grid-cols-3">
            {[
              {
                icon: Users,
                title: "Real testers",
                description:
                  "Neurodivergent users test your website through guided sessions with our Latch AI companion. Three data streams captured: voice, cursor behaviour, and facial expressions.",
              },
              {
                icon: Eye,
                title: "AI analysis",
                description:
                  "Every session is analysed in real-time by AI that maps user behaviour to WCAG criteria. Issues are flagged with evidence and specific recommendations.",
              },
              {
                icon: FileText,
                title: "Actionable reports",
                description:
                  "Receive detailed accessibility reports with severity ratings, WCAG references, and prioritised recommendations your team can act on immediately.",
              },
            ].map((feature) => (
              <div key={feature.title} className="space-y-3">
                <div className="flex h-10 w-10 items-center justify-center bg-primary/10">
                  <feature.icon className="h-5 w-5 text-primary" />
                </div>
                <h3 className="font-mono text-sm font-semibold uppercase tracking-wider">
                  {feature.title}
                </h3>
                <p className="text-sm text-muted-foreground leading-relaxed">
                  {feature.description}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Stats */}
      <section className="border-t border-border px-6 py-16 md:px-12 bg-card">
        <div className="max-w-4xl mx-auto grid grid-cols-3 gap-8 text-center">
          {[
            { value: "15-20%", label: "of the population is neurodivergent" },
            { value: "30-40%", label: "unemployment rate for ND adults" },
            { value: "97%", label: "of websites fail WCAG accessibility" },
          ].map((stat) => (
            <div key={stat.label}>
              <p className="font-mono text-2xl md:text-3xl font-bold text-primary">
                {stat.value}
              </p>
              <p className="mt-2 text-xs text-muted-foreground">
                {stat.label}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-border px-6 py-8 md:px-12">
        <div className="max-w-5xl mx-auto flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="flex h-6 w-6 items-center justify-center bg-primary text-primary-foreground font-mono font-bold text-[10px]">
              OS
            </div>
            <span className="font-mono text-xs text-muted-foreground">
              OpenScouter {new Date().getFullYear()}
            </span>
          </div>
          <div className="flex items-center gap-4 text-xs text-muted-foreground">
            <span>UN SDG 10 — Reduced Inequalities</span>
            <span>UN SDG 8 — Decent Work</span>
          </div>
        </div>
      </footer>
    </div>
  );
}
