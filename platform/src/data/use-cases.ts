export interface UseCaseData {
  slug: string;
  name: string;
  heroHeadline: string;
  heroSub: string;
  problem: {
    heading: string;
    paragraphs: string[];
  };
  approach: {
    heading: string;
    points: { title: string; description: string }[];
  };
  deliverables: string[];
}

export const useCases: Record<string, UseCaseData> = {
  "wcag-compliance": {
    slug: "wcag-compliance",
    name: "WCAG Compliance Audits",
    heroHeadline: "Go Beyond Automated WCAG Scanners",
    heroSub:
      "Automated tools catch less than 30% of accessibility issues. Our neurodivergent testers find the rest.",
    problem: {
      heading: "Automated Scanners Only Tell Half the Story",
      paragraphs: [
        "Tools like Axe and Lighthouse are essential \u2014 but they only detect 30\u201340% of WCAG issues. They can\u2019t tell you if your navigation is confusing, if your form labels make sense, or if your checkout flow causes cognitive overload.",
        "Real compliance requires real human testing. And neurodivergent testers are the most effective humans for the job \u2014 they experience usability friction earlier and more intensely than neurotypical users.",
      ],
    },
    approach: {
      heading: "Human Testing That Catches What Automation Misses",
      points: [
        {
          title: "Trained ND Panel Testing",
          description:
            "Our neurodivergent testers evaluate your site against WCAG 2.2 criteria through real task-based sessions, not checklists.",
        },
        {
          title: "Three-Stream Data Capture",
          description:
            "Facial expressions, cursor behaviour, and voiced feedback are captured simultaneously for complete evidence.",
        },
        {
          title: "AI-Powered WCAG Mapping",
          description:
            "Every issue is automatically tagged to specific WCAG 2.2 success criteria with severity rankings and fix recommendations.",
        },
      ],
    },
    deliverables: [
      "Executive summary with compliance score",
      "Issue-by-issue breakdown mapped to WCAG 2.2 criteria",
      "Video evidence with timestamps for each finding",
      "Prioritised fix recommendations by severity",
      "Re-test option to validate fixes",
    ],
  },
  cro: {
    slug: "cro",
    name: "Conversion Rate Optimisation",
    heroHeadline: "Fix the Friction Your Analytics Can\u2019t See",
    heroSub:
      "Neurodivergent users are your most sensitive conversion signal. If they can\u2019t convert, many others won\u2019t either.",
    problem: {
      heading: "Analytics Tell You What \u2014 Not Why",
      paragraphs: [
        "You know your checkout has a 67% abandonment rate. You can see the drop-off in your funnel. But your analytics can\u2019t tell you why users leave \u2014 especially when the problem is cognitive friction, not a broken button.",
        "Neurodivergent users experience these friction points 3x more intensely. By fixing what blocks them, you fix what slows everyone. It\u2019s the curb-cut effect applied to conversion optimisation.",
      ],
    },
    approach: {
      heading: "The Neurodivergent Early-Signal Advantage",
      points: [
        {
          title: "Friction-First Testing",
          description:
            "ND testers navigate your key conversion flows, revealing friction points that neurotypical users work around subconsciously.",
        },
        {
          title: "Emotion-Mapped Funnels",
          description:
            "See exactly where frustration, confusion, and delight occur in your conversion flow with frame-by-frame emotion data.",
        },
        {
          title: "Behavioural Bottleneck Analysis",
          description:
            "Rage clicks, hesitation zones, and scroll patterns reveal the exact moments users decide to leave.",
        },
      ],
    },
    deliverables: [
      "Conversion flow analysis with friction scores",
      "Emotion heatmaps overlaid on your funnel stages",
      "Rage-click and hesitation zone reports",
      "Prioritised UX fix recommendations",
      "Expected conversion impact estimates",
    ],
  },
  "pre-launch-qa": {
    slug: "pre-launch-qa",
    name: "Pre-Launch QA Testing",
    heroHeadline: "Catch Accessibility Issues Before Launch",
    heroSub:
      "Test with your most demanding users before your product hits the market. Ship with confidence.",
    problem: {
      heading: "Launching Without Real User Testing Is a Gamble",
      paragraphs: [
        "Automated QA catches functional bugs. Code reviews catch logic errors. But neither catches the usability issues that cause real users to struggle, abandon, and complain.",
        "Pre-launch is the cheapest time to fix accessibility issues. Post-launch fixes cost 10x more and come with reputational damage. Testing with neurodivergent users before release catches issues before they reach your mainstream audience.",
      ],
    },
    approach: {
      heading: "48-Hour Turnaround, Pre-Launch Confidence",
      points: [
        {
          title: "Rapid ND Panel Testing",
          description:
            "Our panel of neurodivergent testers evaluates your key user journeys within 48 hours of receiving your brief.",
        },
        {
          title: "Critical Path Coverage",
          description:
            "We focus on your most important flows \u2014 signup, onboarding, checkout, core features \u2014 ensuring the paths that matter most work for everyone.",
        },
        {
          title: "Launch-Ready Report",
          description:
            "A clear, prioritised report your team can action before go-live, with severity rankings to guide your sprint.",
        },
      ],
    },
    deliverables: [
      "Pre-launch accessibility audit report",
      "Critical vs major vs minor issue breakdown",
      "Video evidence for stakeholder sign-off",
      "WCAG 2.2 compliance gap analysis",
      "Post-fix re-test option",
    ],
  },
  "inclusive-design": {
    slug: "inclusive-design",
    name: "Inclusive Design Validation",
    heroHeadline: "Beyond Compliance: Genuinely Inclusive Experiences",
    heroSub:
      "Compliance is the floor, not the ceiling. Validate your designs with real diverse users.",
    problem: {
      heading: "Compliance Doesn\u2019t Equal Inclusion",
      paragraphs: [
        "You can pass every WCAG automated check and still build a product that excludes people. True inclusion means designing for cognitive diversity, not just meeting technical criteria.",
        "15\u201320% of the global population is neurodivergent. If your product doesn\u2019t work for them, it\u2019s not truly inclusive \u2014 and you\u2019re leaving revenue and reputation on the table.",
      ],
    },
    approach: {
      heading: "Validation by Real Diverse Users",
      points: [
        {
          title: "Cognitive Diversity Testing",
          description:
            "Our panel includes testers with ADHD, autism, dyslexia, and other neurodivergent profiles \u2014 real users, not personas.",
        },
        {
          title: "Beyond Checklists",
          description:
            "We test for cognitive accessibility: information overload, unclear hierarchy, confusing language, and sensory overwhelm.",
        },
        {
          title: "Inclusive Design Recommendations",
          description:
            "Reports include not just fixes, but design principles and patterns that make your product work better for everyone.",
        },
      ],
    },
    deliverables: [
      "Inclusive design validation report",
      "Cognitive accessibility assessment",
      "User experience insights from diverse testers",
      "Design pattern recommendations",
      "Inclusive design scorecard",
    ],
  },
  "eaa-readiness": {
    slug: "eaa-readiness",
    name: "European Accessibility Act Readiness",
    heroHeadline: "Get Ready for the European Accessibility Act",
    heroSub:
      "Enforcement begins June 2025. OpenScouter helps you assess, fix, and document your compliance.",
    problem: {
      heading: "The EAA Is Here \u2014 Are You Ready?",
      paragraphs: [
        "The European Accessibility Act (Directive 2019/882) requires all companies selling digital products or services in EU markets to comply with accessibility standards. Enforcement begins June 2025, with penalties varying by member state \u2014 including fines and market restrictions.",
        "The EAA covers e-commerce, banking, transport, telecommunications, and public services. If your business operates in the EU, you need to act now. Automated scanners alone won\u2019t provide the evidence regulators expect.",
      ],
    },
    approach: {
      heading: "Compliance Evidence Beyond Automation",
      points: [
        {
          title: "Human-Verified Compliance Testing",
          description:
            "Our ND panel tests your product against WCAG 2.2 criteria \u2014 the standard referenced by the EAA \u2014 providing evidence that goes beyond automated scans.",
        },
        {
          title: "Regulatory Documentation",
          description:
            "Reports are structured to support compliance documentation, with clear WCAG mapping and remediation evidence.",
        },
        {
          title: "Ongoing Compliance Monitoring",
          description:
            "Regular testing ensures you maintain compliance as your product evolves, with re-test options for every release.",
        },
      ],
    },
    deliverables: [
      "EAA readiness assessment report",
      "WCAG 2.2 compliance gap analysis",
      "Prioritised remediation roadmap",
      "Compliance documentation for regulators",
      "Ongoing monitoring and re-test options",
    ],
  },
};

export const useCaseOrder = [
  "wcag-compliance",
  "cro",
  "pre-launch-qa",
  "inclusive-design",
  "eaa-readiness",
];
