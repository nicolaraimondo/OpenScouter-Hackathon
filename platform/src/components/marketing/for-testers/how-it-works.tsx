"use client";

import { useInView } from "@/hooks/use-in-view";

const steps = [
  {
    number: "1",
    title: "Sign Up & Connect Telegram",
    description:
      "Create your account, tell us about your neurodivergent profile, and connect Telegram to receive job offers.",
    illustration: SignUpIllustration,
  },
  {
    number: "2",
    title: "Accept a Job",
    description:
      "We'll send matching jobs to your Telegram. Accept the ones that interest you — there's no obligation.",
    illustration: NotificationIllustration,
  },
  {
    number: "3",
    title: "Test with Our Extension",
    description:
      "Install the Neuro Assist Chrome extension. It watches how you interact — where you click, how you scroll, and optionally your facial reactions. You can pause anytime. Your face is never shown to clients — AI processes it into anonymous patterns.",
    illustration: BrowserIllustration,
  },
  {
    number: "4",
    title: "Get Paid",
    description:
      "Complete the session, leave feedback, and get paid directly to your bank account via Stripe.",
    illustration: PaymentIllustration,
  },
];

function SignUpIllustration() {
  return (
    <svg width="128" height="96" viewBox="0 0 128 96" fill="none" aria-hidden="true" data-decorative="true">
      <rect x="24" y="16" width="80" height="56" rx="8" stroke="#00D4AA" strokeWidth="2" fill="#00D4AA" fillOpacity="0.05" />
      <path d="M64 36L74 46H54L64 36Z" fill="#00D4AA" fillOpacity="0.3" />
      <circle cx="64" cy="52" r="4" fill="#00D4AA" fillOpacity="0.4" />
      <rect x="50" y="60" width="28" height="4" rx="2" fill="#00D4AA" fillOpacity="0.2" />
    </svg>
  );
}

function NotificationIllustration() {
  return (
    <svg width="128" height="96" viewBox="0 0 128 96" fill="none" aria-hidden="true" data-decorative="true">
      <rect x="40" y="12" width="48" height="72" rx="8" stroke="#00D4AA" strokeWidth="2" fill="#00D4AA" fillOpacity="0.05" />
      <rect x="48" y="28" width="32" height="6" rx="3" fill="#00D4AA" fillOpacity="0.2" />
      <rect x="48" y="40" width="24" height="4" rx="2" fill="#00D4AA" fillOpacity="0.15" />
      <rect x="48" y="50" width="28" height="4" rx="2" fill="#00D4AA" fillOpacity="0.15" />
      <circle cx="76" cy="22" r="6" fill="#00D4AA" />
      <text x="76" y="25" textAnchor="middle" fill="white" fontSize="8" fontWeight="bold">1</text>
    </svg>
  );
}

function BrowserIllustration() {
  return (
    <svg width="128" height="96" viewBox="0 0 128 96" fill="none" aria-hidden="true" data-decorative="true">
      <rect x="16" y="12" width="96" height="72" rx="6" stroke="#00D4AA" strokeWidth="2" fill="#00D4AA" fillOpacity="0.05" />
      <rect x="16" y="12" width="96" height="16" rx="6" fill="#0B1D3A" fillOpacity="0.3" />
      <circle cx="28" cy="20" r="2.5" fill="#FF6B6B" fillOpacity="0.6" />
      <circle cx="36" cy="20" r="2.5" fill="#FFD93D" fillOpacity="0.6" />
      <circle cx="44" cy="20" r="2.5" fill="#00D4AA" fillOpacity="0.6" />
      <rect x="52" y="17" width="48" height="6" rx="3" fill="white" fillOpacity="0.1" />
      <polygon points="64,44 72,56 56,56" fill="#00D4AA" fillOpacity="0.4" />
      <rect x="28" y="62" width="72" height="4" rx="2" fill="#00D4AA" fillOpacity="0.15" />
      <rect x="28" y="70" width="48" height="4" rx="2" fill="#00D4AA" fillOpacity="0.1" />
    </svg>
  );
}

function PaymentIllustration() {
  return (
    <svg width="128" height="96" viewBox="0 0 128 96" fill="none" aria-hidden="true" data-decorative="true">
      <rect x="32" y="28" width="64" height="40" rx="8" stroke="#00D4AA" strokeWidth="2" fill="#00D4AA" fillOpacity="0.05" />
      <rect x="32" y="28" width="64" height="12" rx="8" fill="#00D4AA" fillOpacity="0.15" />
      <circle cx="64" cy="52" r="8" fill="#00D4AA" fillOpacity="0.2" />
      <text x="64" y="56" textAnchor="middle" fill="#00D4AA" fontSize="12" fontWeight="bold">£</text>
      <path d="M64 16L64 28" stroke="#00D4AA" strokeWidth="2" strokeDasharray="4 2" />
      <circle cx="64" cy="14" r="4" fill="#00D4AA" fillOpacity="0.3" />
    </svg>
  );
}

export function TesterHowItWorks() {
  const { ref, isInView } = useInView(0.1);

  return (
    <section ref={ref} className="px-6 py-section md:px-12 bg-off-white">
      <div className="max-w-content mx-auto">
        <h2 className="text-h2 font-heading text-foreground text-center mb-12">
          How It Works
        </h2>

        <div className="max-w-2xl mx-auto relative">
          {/* Vertical timeline line */}
          <div
            className="absolute left-5 top-0 bottom-0 w-0.5 bg-gradient-to-b from-teal to-light-grey hidden md:block"
            aria-hidden="true"
            data-decorative="true"
          />

          <div className="space-y-10">
            {steps.map((step, i) => {
              const Illustration = step.illustration;
              return (
                <div
                  key={step.number}
                  className={`relative flex gap-6 items-start transition-all duration-700 ${
                    isInView
                      ? "opacity-100 translate-y-0"
                      : "opacity-0 translate-y-4"
                  }`}
                  style={{ transitionDelay: `${i * 200}ms` }}
                >
                  {/* Step number */}
                  <div className="relative z-10 w-10 h-10 rounded-full bg-teal text-white flex items-center justify-center text-lg font-bold shrink-0">
                    {step.number}
                  </div>

                  {/* Content */}
                  <div className="flex-1 pb-2">
                    <h3 className="text-base font-semibold font-heading text-foreground mb-2">
                      {step.title}
                    </h3>
                    <p className="text-sm text-medium-grey leading-relaxed mb-4">
                      {step.description}
                    </p>
                    <Illustration />
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}
