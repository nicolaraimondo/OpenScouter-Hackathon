import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Navigation } from "@/components/marketing/navigation";
import { Footer } from "@/components/marketing/footer";
import {
  ArrowRight,
  CheckCircle,
  MessageCircle,
  Clock,
  PoundSterling,
  Brain,
  Shield,
} from "lucide-react";

export const metadata = {
  title: "Become a Tester | OpenScouter",
  description:
    "Get paid to test websites as a neurodivergent expert. Flexible hours, fair pay, and meaningful work.",
};

const benefits = [
  {
    icon: PoundSterling,
    title: "Fair Pay",
    description:
      "Earn £25 per completed test session. Payments processed weekly via Stripe.",
  },
  {
    icon: Clock,
    title: "Flexible Hours",
    description:
      "Test on your own schedule. Pick up jobs when they suit you — no minimum commitment.",
  },
  {
    icon: Brain,
    title: "Your Expertise Matters",
    description:
      "Your neurodivergent perspective is the product. Companies pay for your unique way of experiencing the web.",
  },
  {
    icon: Shield,
    title: "Safe & Private",
    description:
      "Your diagnostic details are never shared with clients. You control what companies see.",
  },
];

const steps = [
  {
    number: "1",
    title: "Sign Up & Connect Telegram",
    description:
      "Create your account, tell us about your neurodivergent profile, and connect Telegram to receive job offers.",
  },
  {
    number: "2",
    title: "Accept a Job",
    description:
      "We'll send matching jobs to your Telegram. Accept the ones that interest you.",
  },
  {
    number: "3",
    title: "Test with Our Extension",
    description:
      "Install the Neuro Assist Chrome extension. It captures your behaviour, facial expressions, and voice feedback as you test.",
  },
  {
    number: "4",
    title: "Get Paid",
    description:
      "Complete the session, leave feedback, and get paid directly to your bank account.",
  },
];

const requirements = [
  "You identify as neurodivergent (ADHD, dyslexia, autism, dyspraxia, or other)",
  "You have a laptop or desktop with Chrome installed",
  "You have a Telegram account (for receiving job offers)",
  "You have a webcam (for optional facial expression capture)",
  "You are 18 or older",
];

export default function ForTestersPage() {
  return (
    <div className="min-h-screen bg-background">
      <Navigation />

      {/* Hero */}
      <section className="bg-deep-navy px-6 pt-32 pb-20 md:px-12 md:pt-40 md:pb-28">
        <div className="max-w-content mx-auto max-w-3xl">
          <p className="text-teal text-sm font-medium mb-3 uppercase tracking-wider">
            For Testers
          </p>
          <h1 className="text-h1 md:text-hero font-heading text-white">
            Get Paid to Test Websites — Your Brain Is the Superpower
          </h1>
          <p className="mt-4 text-body-lg text-white/70 max-w-prose">
            Companies need neurodivergent testers to find the usability problems
            their tools miss. Earn money on your own schedule while making the
            web more accessible for everyone.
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
        </div>
      </section>

      {/* Benefits */}
      <section className="px-6 py-section md:px-12">
        <div className="max-w-content mx-auto">
          <h2 className="text-h2 font-heading text-foreground text-center mb-12">
            Why Test with OpenScouter?
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {benefits.map((benefit) => (
              <div
                key={benefit.title}
                className="p-6 bg-white rounded-lg shadow-sm border border-light-grey"
              >
                <benefit.icon className="h-6 w-6 text-teal mb-3" />
                <h3 className="text-base font-semibold font-heading text-foreground mb-2">
                  {benefit.title}
                </h3>
                <p className="text-sm text-medium-grey leading-relaxed">
                  {benefit.description}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* How It Works */}
      <section className="px-6 py-section md:px-12 bg-off-white">
        <div className="max-w-content mx-auto">
          <h2 className="text-h2 font-heading text-foreground text-center mb-12">
            How It Works
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-4 gap-8">
            {steps.map((step) => (
              <div key={step.number} className="text-center">
                <div className="w-10 h-10 rounded-full bg-teal text-white flex items-center justify-center text-lg font-bold mx-auto mb-4">
                  {step.number}
                </div>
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
      </section>

      {/* Requirements */}
      <section className="px-6 py-section md:px-12">
        <div className="max-w-content mx-auto max-w-prose">
          <h2 className="text-h2 font-heading text-foreground mb-8">
            What You Need
          </h2>
          <ul className="space-y-4">
            {requirements.map((item) => (
              <li
                key={item}
                className="flex items-start gap-3 text-base text-foreground"
              >
                <CheckCircle className="h-5 w-5 text-teal shrink-0 mt-0.5" />
                {item}
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* Telegram Highlight */}
      <section className="px-6 py-section md:px-12 bg-off-white">
        <div className="max-w-content mx-auto max-w-2xl text-center">
          <MessageCircle className="h-10 w-10 text-[#2AABEE] mx-auto mb-4" />
          <h2 className="text-h2 font-heading text-foreground mb-4">
            Everything Happens Through Telegram
          </h2>
          <p className="text-medium-grey mb-2">
            Job offers, test links, and payment confirmations — all delivered
            straight to your Telegram. No email clutter, no app to download.
          </p>
          <p className="text-sm text-medium-grey">
            You&apos;ll connect your Telegram account during onboarding.
          </p>
        </div>
      </section>

      {/* CTA Banner */}
      <section className="px-6 py-section md:px-12 bg-deep-navy">
        <div className="max-w-content mx-auto text-center">
          <h2 className="text-h2 font-heading text-white mb-4">
            Ready to start testing?
          </h2>
          <p className="text-white/60 mb-8 max-w-xl mx-auto">
            Sign up in 5 minutes. Connect Telegram, tell us about your
            neurodivergent profile, and start earning.
          </p>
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
      </section>

      <Footer />
    </div>
  );
}
