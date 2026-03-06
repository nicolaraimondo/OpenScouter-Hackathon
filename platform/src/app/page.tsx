import Link from "next/link";
import { buttonVariants } from "@/components/ui/button";
import {
  Card,
  CardHeader,
  CardTitle,
  CardDescription,
  CardContent,
  CardFooter,
} from "@/components/ui/card";
import { ArrowRight, Check } from "lucide-react";
import { Navigation } from "@/components/marketing/navigation";
import { HeroSection } from "@/components/marketing/hero-section";
import { StatsRow } from "@/components/marketing/stats-row";
import { CanaryResearch } from "@/components/marketing/canary-research";
import { TechnologyShowcase } from "@/components/marketing/technology-showcase";
import { HowItWorks } from "@/components/marketing/how-it-works";
import { EAAUrgency } from "@/components/marketing/eaa-urgency";
import { Testimonials } from "@/components/marketing/testimonials";
import { Footer } from "@/components/marketing/footer";

export default function LandingPage() {
  return (
    <div className="min-h-screen bg-background">
      <Navigation />
      <main id="main-content">
      <HeroSection />
      <StatsRow />
      <CanaryResearch />
      <TechnologyShowcase />
      <HowItWorks />
      <EAAUrgency />
      <Testimonials />

      {/* Pricing */}
      <section id="pricing" className="px-6 py-section md:px-12 bg-deep-navy">
        <div className="max-w-content mx-auto">
          <h2 className="text-h2 md:text-h1 font-heading text-white text-center mb-4">
            Plans that scale with your accessibility goals
          </h2>
          <p className="text-center text-white/70 mb-4 max-w-2xl mx-auto">
            Whether you&apos;re validating a single product or scaling across your portfolio, there&apos;s a plan for your team.
          </p>
          <p className="text-center text-white/60 text-sm mb-12 max-w-xl mx-auto">
            No long-term contracts. Your first report in 48 hours.
          </p>

          <div className="grid grid-cols-1 gap-card-gap md:grid-cols-3">
            {/* Starter */}
            <Card className="flex flex-col border-border">
              <CardHeader>
                <CardDescription>Starter</CardDescription>
                <CardTitle>
                  <span className="text-lg md:text-xl font-bold">
                    Perfect for teams just starting
                  </span>
                </CardTitle>
                <p className="text-sm text-muted-foreground">
                  5 tests per month
                </p>
              </CardHeader>
              <CardContent className="flex-1">
                <ul className="space-y-3">
                  {[
                    "5 accessibility tests",
                    "Standard ND profiles",
                    "PDF reports",
                    "Email support",
                  ].map((feature) => (
                    <li
                      key={feature}
                      className="flex items-center gap-2 text-sm text-muted-foreground"
                    >
                      <Check className="h-4 w-4 text-teal shrink-0" aria-hidden="true" />
                      {feature}
                    </li>
                  ))}
                </ul>
              </CardContent>
              <CardFooter>
                <Link href="/register" className={buttonVariants({ variant: "outline", className: "w-full" })}>
                  Get Early Access
                </Link>
              </CardFooter>
            </Card>

            {/* Growth (highlighted) */}
            <Card className="flex flex-col border-2 border-primary relative">
              <div className="absolute -top-3 left-1/2 -translate-x-1/2 px-3 py-0.5 rounded-full bg-primary text-white text-xs font-medium" aria-hidden="true">
                Most popular
              </div>
              <CardHeader>
                <CardDescription>Growth <span className="sr-only">(Most popular plan)</span></CardDescription>
                <CardTitle>
                  <span className="text-lg md:text-xl font-bold">
                    For growing teams
                  </span>
                </CardTitle>
                <p className="text-sm text-muted-foreground">
                  12 tests per month
                </p>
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
                    <li
                      key={feature}
                      className="flex items-center gap-2 text-sm text-muted-foreground"
                    >
                      <Check className="h-4 w-4 text-teal shrink-0" aria-hidden="true" />
                      {feature}
                    </li>
                  ))}
                </ul>
              </CardContent>
              <CardFooter>
                <a href="mailto:hello@openscouter.com" className={buttonVariants({ className: "w-full gap-2" })}>
                  Book a Demo
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </a>
              </CardFooter>
            </Card>

            {/* Enterprise */}
            <Card className="flex flex-col border-border">
              <CardHeader>
                <CardDescription>Enterprise</CardDescription>
                <CardTitle>
                  <span className="text-2xl md:text-3xl font-bold">
                    Custom
                  </span>
                </CardTitle>
                <p className="text-sm text-muted-foreground">
                  Tailored to your needs
                </p>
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
                    <li
                      key={feature}
                      className="flex items-center gap-2 text-sm text-muted-foreground"
                    >
                      <Check className="h-4 w-4 text-teal shrink-0" aria-hidden="true" />
                      {feature}
                    </li>
                  ))}
                </ul>
              </CardContent>
              <CardFooter>
                <a href="mailto:hello@openscouter.com" className={buttonVariants({ variant: "outline", className: "w-full" })}>
                  Talk to Us
                </a>
              </CardFooter>
            </Card>
          </div>
        </div>
      </section>
      </main>

      <Footer />
    </div>
  );
}
