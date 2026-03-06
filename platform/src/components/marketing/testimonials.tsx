"use client";

import { useInView } from "@/hooks/use-in-view";
import { Quote } from "lucide-react";

const featuredQuote = {
  text: "I\u2019m embracing your differences. I want to include you because you are different. I love it. I absolutely love it. It\u2019s about time.",
  role: "Digital Product & Marketing Manager",
  company: "Digicel",
};

const testimonials = [
  {
    text: "If you can make the experience accessible for neurodivergent people, you\u2019re not just helping them \u2014 you\u2019re benefiting everyone.",
    role: "UX Researcher",
    company: "Indeed",
    accent: "border-teal",
  },
  {
    text: "A lot of businesses can\u2019t afford $10,000 for accessibility testing. That\u2019s a shame \u2014 it makes the web less accessible for everyone.",
    role: "UI/UX Designer",
    company: "Reneum Labs",
    accent: "border-coral",
  },
  {
    text: "WCAG guidelines support everyone. Closed captions help deaf people \u2014 but most neurodivergent people use them too, and so does everyone else.",
    role: "Founder",
    company: "Another Web Is Possible",
    accent: "border-yellow-500",
  },
  {
    text: "If users flag your site as difficult \u2014 you can reach out and say: we have a community who found this frustrating. Would you like to hear how to fix it?",
    role: "Founder",
    company: "The Compression Company",
    accent: "border-teal",
  },
  {
    text: "Neurodivergent tribunal cases are now the number one health condition in UK employment tribunals \u2014 rising to 13% of cases last year.",
    role: "CEO",
    company: "National Neurodiversity Training",
    accent: "border-coral",
  },
  {
    text: "Pattern recognition is integral to the neurodivergent brain \u2014 a trait that, when supported by the right tools, becomes a strength.",
    role: "COO",
    company: "The Neurocognitive Clinic",
    accent: "border-yellow-500",
  },
];

export function Testimonials() {
  const { ref, isInView } = useInView(0.1);

  return (
    <section
      ref={ref}
      className="px-6 py-section md:px-12 bg-deep-navy overflow-hidden"
    >
      <div className="max-w-content mx-auto">
        {/* Section heading */}
        <div
          className={`text-center mb-12 transition-all duration-700 ${
            isInView
              ? "opacity-100 translate-y-0"
              : "opacity-0 translate-y-4"
          }`}
        >
          <h2 className="text-h2 md:text-h1 font-heading text-white">
            We spoke with industry voices
          </h2>
        </div>

        {/* Featured quote */}
        <div
          className={`mb-10 p-8 rounded-xl bg-white/5 border border-white/10 transition-all duration-700 delay-100 ${
            isInView
              ? "opacity-100 translate-y-0"
              : "opacity-0 translate-y-4"
          }`}
        >
          <Quote className="h-8 w-8 text-teal mb-4" />
          <blockquote className="text-xl md:text-2xl font-heading text-white italic leading-relaxed mb-6">
            &ldquo;{featuredQuote.text}&rdquo;
          </blockquote>
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-full bg-teal/20 flex items-center justify-center">
              <span className="text-sm font-bold text-teal">
                {featuredQuote.role[0]}
              </span>
            </div>
            <div>
              <p className="text-sm font-semibold text-white/90">
                {featuredQuote.role}
              </p>
              <p className="text-xs text-white/50">{featuredQuote.company}</p>
            </div>
          </div>
        </div>

        {/* Testimonial grid */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          {testimonials.map((t, i) => (
            <div
              key={i}
              className={`p-6 rounded-xl bg-white/5 border-t-[3px] ${t.accent} transition-all duration-700 ${
                isInView
                  ? "opacity-100 translate-y-0"
                  : "opacity-0 translate-y-4"
              }`}
              style={{ transitionDelay: `${200 + i * 100}ms` }}
            >
              <Quote className="h-5 w-5 text-white/30 mb-3" />
              <blockquote className="text-sm text-white/80 leading-relaxed mb-5">
                &ldquo;{t.text}&rdquo;
              </blockquote>
              <div className="flex items-center gap-3 mt-auto">
                <div className="w-8 h-8 rounded-full bg-white/10 flex items-center justify-center">
                  <span className="text-xs font-bold text-white/70">
                    {t.role[0]}
                  </span>
                </div>
                <div>
                  <p className="text-xs font-semibold text-white/80">
                    {t.role}
                  </p>
                  <p className="text-xs text-white/40">{t.company}</p>
                </div>
              </div>
            </div>
          ))}
        </div>

        {/* Closing statement */}
        <div
          className={`mt-12 text-center transition-all duration-700 delay-700 ${
            isInView
              ? "opacity-100 translate-y-0"
              : "opacity-0 translate-y-4"
          }`}
        >
          <p className="text-xl md:text-2xl font-heading text-teal italic">
            &ldquo;If a product works for neurodivergent users &mdash; it works
            better for everyone.&rdquo;
          </p>
        </div>
      </div>
    </section>
  );
}
