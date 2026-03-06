"use client";

import { useInView } from "@/hooks/use-in-view";
import {
  PoundSterling,
  Clock,
  Brain,
  Shield,
  Users,
} from "lucide-react";

const benefits = [
  {
    icon: PoundSterling,
    title: "Fair Pay",
    description:
      "Earn £25 per completed test session. Payments processed weekly via Stripe directly to your bank account.",
  },
  {
    icon: Clock,
    title: "Flexible Hours",
    description:
      "Test on your own schedule. Pick up jobs when they suit you — no minimum commitment, no fixed hours.",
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
      "Clients see your feedback, not your identity. All session data is encrypted and you can delete your account at any time.",
  },
];

const communityBenefit = {
  icon: Users,
  title: "Join a Growing Community",
  description:
    "Be part of a network of neurodivergent testers who are reshaping how the web gets built. Your work directly improves digital accessibility for millions.",
};

export function TesterBenefits() {
  const { ref, isInView } = useInView(0.1);

  return (
    <section ref={ref} className="px-6 py-section md:px-12">
      <div className="max-w-content mx-auto">
        <h2 className="text-h2 font-heading text-foreground text-center mb-12">
          Why Test with OpenScouter?
        </h2>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {benefits.map((benefit, i) => (
            <div
              key={benefit.title}
              className={`p-6 bg-white rounded-lg shadow-sm border border-light-grey border-l-[3px] border-l-teal transition-all duration-700 ${
                isInView
                  ? "opacity-100 translate-y-0"
                  : "opacity-0 translate-y-4"
              }`}
              style={{ transitionDelay: `${i * 150}ms` }}
            >
              <div className="w-14 h-14 rounded-xl bg-teal/10 flex items-center justify-center mb-4">
                <benefit.icon className="h-7 w-7 text-teal" />
              </div>
              <h3 className="text-base font-semibold font-heading text-foreground mb-2">
                {benefit.title}
              </h3>
              <p className="text-sm text-medium-grey leading-relaxed">
                {benefit.description}
              </p>
            </div>
          ))}
        </div>

        {/* Community card spanning full width */}
        <div
          className={`mt-6 p-6 bg-white rounded-lg shadow-sm border border-light-grey border-l-[3px] border-l-teal transition-all duration-700 ${
            isInView
              ? "opacity-100 translate-y-0"
              : "opacity-0 translate-y-4"
          }`}
          style={{ transitionDelay: "600ms" }}
        >
          <div className="flex flex-col md:flex-row md:items-center gap-4">
            <div className="w-14 h-14 rounded-xl bg-teal/10 flex items-center justify-center shrink-0">
              <communityBenefit.icon className="h-7 w-7 text-teal" />
            </div>
            <div>
              <h3 className="text-base font-semibold font-heading text-foreground mb-1">
                {communityBenefit.title}
              </h3>
              <p className="text-sm text-medium-grey leading-relaxed">
                {communityBenefit.description}
              </p>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
