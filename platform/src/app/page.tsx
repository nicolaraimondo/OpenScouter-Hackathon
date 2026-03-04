import Link from "next/link";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardHeader,
  CardTitle,
  CardDescription,
  CardContent,
  CardFooter,
} from "@/components/ui/card";
import {
  Eye,
  Users,
  FileText,
  ArrowRight,
  Shield,
  Check,
  Quote,
} from "lucide-react";

export default function LandingPage() {
  return (
    <div className="min-h-screen bg-background">
      {/* Nav */}
      <nav className="flex items-center justify-between border-b border-border bg-deep-navy px-6 py-4 md:px-12">
        <div className="flex items-center gap-2.5">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-teal text-white font-semibold text-sm">
            OS
          </div>
          <span className="text-sm font-semibold tracking-wide text-white">
            OpenScouter
          </span>
        </div>
        <div className="flex items-center gap-3">
          <Link href="/login">
            <Button variant="ghost" size="sm" className="text-white/80 hover:text-white hover:bg-white/10">
              Sign in
            </Button>
          </Link>
          <Link href="/register">
            <Button size="sm">Get started</Button>
          </Link>
        </div>
      </nav>

      {/* Hero */}
      <section className="px-6 py-20 md:px-12 md:py-32 max-w-content mx-auto">
        <div className="max-w-3xl">
          <div className="inline-flex items-center gap-2 px-3 py-1 mb-6 rounded-md border border-primary/20 bg-primary/5 text-primary text-xs font-medium">
            <Shield className="h-3 w-3" />
            SDG 10: Reduced Inequalities
          </div>

          <h1 className="text-b2b-h1 md:text-[2.5rem] md:leading-[1.25] text-foreground">
            Your site is losing 15-20% of potential conversions from neurodivergent users.{" "}
            <span className="text-primary">We find the friction. You fix the revenue.</span>
          </h1>

          <p className="mt-6 text-lg text-muted-foreground max-w-2xl leading-relaxed">
            OpenScouter connects you with neurodivergent testers who evaluate your
            website through real experience. AI-powered analysis turns every session
            into actionable accessibility insights and conversion uplift.
          </p>

          <div className="mt-10 flex flex-wrap items-center gap-4">
            <Link href="/register">
              <Button size="lg" className="gap-2">
                Start a Free Accessibility Audit
                <ArrowRight className="h-4 w-4" />
              </Button>
            </Link>
            <a href="#pricing">
              <Button variant="outline" size="lg">
                See pricing
              </Button>
            </a>
            <a href="mailto:hello@openscouter.com">
              <Button variant="ghost" size="lg" className="text-muted-foreground hover:text-foreground">
                Book a demo
              </Button>
            </a>
          </div>
        </div>
      </section>

      {/* How it works */}
      <section className="px-6 py-section md:px-12">
        <div className="max-w-content mx-auto">
          <h2 className="text-b2b-h2 text-foreground text-center mb-12">
            How it works
          </h2>
          <div className="grid grid-cols-1 gap-card-gap md:grid-cols-3">
            {[
              {
                icon: Users,
                title: "Real testers",
                description:
                  "Neurodivergent users test your website through guided sessions. Three data streams captured: voice, cursor behaviour, and facial expressions.",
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
              <div key={feature.title} className="space-y-4 p-6 bg-card rounded-lg shadow-card">
                <div className="flex h-12 w-12 items-center justify-center rounded-lg bg-teal-light">
                  <feature.icon className="h-6 w-6 text-primary" />
                </div>
                <h3 className="text-b2b-h3 text-foreground">
                  {feature.title}
                </h3>
                <p className="text-b2b-body text-muted-foreground">
                  {feature.description}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Stats */}
      <section className="px-6 py-16 md:px-12 bg-deep-navy">
        <div className="max-w-content mx-auto grid grid-cols-3 gap-8 text-center">
          {[
            { value: "15-20%", label: "of the population is neurodivergent" },
            { value: "30-40%", label: "unemployment rate for ND adults" },
            { value: "97%", label: "of websites fail WCAG accessibility" },
          ].map((stat) => (
            <div key={stat.label}>
              <p className="text-2xl md:text-3xl font-bold text-teal">
                {stat.value}
              </p>
              <p className="mt-2 text-sm text-white/60">
                {stat.label}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* Social proof strip */}
      <section className="px-6 py-12 md:px-12 border-t border-border">
        <div className="max-w-content mx-auto text-center">
          <p className="text-b2b-caption text-muted-foreground uppercase tracking-wider mb-8">
            Trusted by accessibility-focused teams
          </p>
          <div className="flex items-center justify-center gap-12 opacity-40">
            {["Fintech Co", "HealthTech", "EdTech Ltd", "GovUK Partner"].map((name) => (
              <span key={name} className="text-sm font-medium text-foreground">
                {name}
              </span>
            ))}
          </div>
        </div>
      </section>

      {/* Case study / testimonial */}
      <section className="px-6 py-section md:px-12">
        <div className="max-w-content mx-auto max-w-3xl">
          <Card className="border-l-4 border-l-teal border-border p-8 md:p-10">
            <div className="flex gap-4">
              <Quote className="h-8 w-8 text-teal shrink-0 mt-1" />
              <div>
                <blockquote className="text-lg md:text-xl text-foreground leading-relaxed">
                  &ldquo;OpenScouter helped us identify 23 accessibility issues we&apos;d never
                  have found with automated tools alone. Our checkout conversion rate
                  improved by 18% within two months.&rdquo;
                </blockquote>
                <p className="mt-4 text-sm font-medium text-muted-foreground">
                  &mdash; Head of Product, FintechCo
                </p>
              </div>
            </div>
          </Card>
        </div>
      </section>

      {/* Pricing preview */}
      <section id="pricing" className="px-6 py-section md:px-12 bg-deep-navy">
        <div className="max-w-content mx-auto">
          <h2 className="text-b2b-h2 text-white text-center mb-4">
            Simple, transparent pricing
          </h2>
          <p className="text-center text-white/60 mb-12 max-w-xl mx-auto">
            Choose the plan that fits your accessibility testing needs.
            All plans include real neurodivergent testers and AI-powered analysis.
          </p>

          <div className="grid grid-cols-1 gap-card-gap md:grid-cols-3">
            {/* Starter */}
            <Card className="flex flex-col border-border">
              <CardHeader>
                <CardDescription>Starter</CardDescription>
                <CardTitle>
                  <span className="text-2xl md:text-3xl font-bold">£2,000</span>
                  <span className="text-sm font-normal text-muted-foreground">/mo</span>
                </CardTitle>
                <p className="text-sm text-muted-foreground">5 tests per month</p>
              </CardHeader>
              <CardContent className="flex-1">
                <ul className="space-y-3">
                  {[
                    "5 accessibility tests",
                    "Standard ND profiles",
                    "PDF reports",
                    "Email support",
                  ].map((feature) => (
                    <li key={feature} className="flex items-center gap-2 text-sm text-muted-foreground">
                      <Check className="h-4 w-4 text-teal shrink-0" />
                      {feature}
                    </li>
                  ))}
                </ul>
              </CardContent>
              <CardFooter>
                <Link href="/register" className="w-full">
                  <Button variant="outline" className="w-full">
                    Get started
                  </Button>
                </Link>
              </CardFooter>
            </Card>

            {/* Growth (highlighted) */}
            <Card className="flex flex-col border-2 border-primary relative">
              <div className="absolute -top-3 left-1/2 -translate-x-1/2 px-3 py-0.5 rounded-full bg-primary text-white text-xs font-medium">
                Most popular
              </div>
              <CardHeader>
                <CardDescription>Growth</CardDescription>
                <CardTitle>
                  <span className="text-2xl md:text-3xl font-bold">£4,000</span>
                  <span className="text-sm font-normal text-muted-foreground">/mo</span>
                </CardTitle>
                <p className="text-sm text-muted-foreground">12 tests per month</p>
              </CardHeader>
              <CardContent className="flex-1">
                <ul className="space-y-3">
                  {[
                    "12 accessibility tests",
                    "All ND profiles",
                    "Interactive reports",
                    "Priority support",
                    "Team access",
                  ].map((feature) => (
                    <li key={feature} className="flex items-center gap-2 text-sm text-muted-foreground">
                      <Check className="h-4 w-4 text-teal shrink-0" />
                      {feature}
                    </li>
                  ))}
                </ul>
              </CardContent>
              <CardFooter>
                <Link href="/register" className="w-full">
                  <Button className="w-full gap-2">
                    Get started
                    <ArrowRight className="h-4 w-4" />
                  </Button>
                </Link>
              </CardFooter>
            </Card>

            {/* Enterprise */}
            <Card className="flex flex-col border-border">
              <CardHeader>
                <CardDescription>Enterprise</CardDescription>
                <CardTitle>
                  <span className="text-2xl md:text-3xl font-bold">Custom</span>
                </CardTitle>
                <p className="text-sm text-muted-foreground">Tailored to your needs</p>
              </CardHeader>
              <CardContent className="flex-1">
                <ul className="space-y-3">
                  {[
                    "Unlimited tests",
                    "Custom ND matching",
                    "API access",
                    "Dedicated account manager",
                    "SLA guarantee",
                  ].map((feature) => (
                    <li key={feature} className="flex items-center gap-2 text-sm text-muted-foreground">
                      <Check className="h-4 w-4 text-teal shrink-0" />
                      {feature}
                    </li>
                  ))}
                </ul>
              </CardContent>
              <CardFooter>
                <a href="mailto:hello@openscouter.com" className="w-full">
                  <Button variant="outline" className="w-full">
                    Contact sales
                  </Button>
                </a>
              </CardFooter>
            </Card>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-border bg-deep-navy px-6 py-8 md:px-12">
        <div className="max-w-content mx-auto flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="flex h-6 w-6 items-center justify-center rounded bg-teal text-white font-semibold text-[10px]">
              OS
            </div>
            <span className="text-xs text-white/50">
              OpenScouter {new Date().getFullYear()}
            </span>
          </div>
          <div className="flex items-center gap-4 text-xs text-white/50">
            <span>UN SDG 10 — Reduced Inequalities</span>
            <span>UN SDG 8 — Decent Work</span>
          </div>
        </div>
      </footer>
    </div>
  );
}
