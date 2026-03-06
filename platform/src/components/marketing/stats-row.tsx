"use client";

import { useInView } from "@/hooks/use-in-view";

const stats = [
  {
    value: "15–20%",
    description: "of the global population is neurodivergent",
    bridge: "If your product doesn\u2019t work for them, it doesn\u2019t work for 1 in 5 customers.",
    source: "Nancy Doyle, British Medical Bulletin, 2020",
  },
  {
    value: "71%",
    description: "of users with access needs leave sites they find hard to use",
    bridge: "That\u2019s your customers leaving.",
    source: "ClickAway Pound Survey",
  },
  {
    value: "97%",
    description: "of the top 1M websites have accessibility errors",
    bridge: "Yours is probably one of them.",
    source: "WebAIM Million 2024",
  },
];

export function StatsRow() {
  const { ref, isInView } = useInView(0.2);

  return (
    <section
      ref={ref}
      className="px-6 py-16 md:py-20 md:px-12 bg-[#0E2244]"
    >
      <div className="max-w-content mx-auto grid grid-cols-1 md:grid-cols-3 gap-10 text-center">
        {stats.map((stat, i) => (
          <div
            key={stat.value}
            className={`transition-all duration-700 ${
              isInView
                ? "opacity-100 translate-y-0"
                : "opacity-0 translate-y-4"
            }`}
            style={{ transitionDelay: `${i * 150}ms` }}
          >
            <p className="text-4xl md:text-5xl font-bold text-teal font-heading">
              {stat.value}
            </p>
            <p className="mt-3 text-base text-white/80">{stat.description}</p>
            <p className="mt-2 text-sm text-teal/80 font-medium">{stat.bridge}</p>
            <p className="mt-1 text-xs text-white/30 italic">{stat.source}</p>
          </div>
        ))}
      </div>
    </section>
  );
}
