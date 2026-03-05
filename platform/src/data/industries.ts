import {
  ShoppingCart,
  Shield,
  Cpu,
  Smartphone,
  FormInput,
  BarChart3,
  Lock,
  FileText,
  Users,
  Languages,
  Gauge,
  Brain,
  ScanFace,
  MousePointerClick,
} from "lucide-react";

export interface IndustryData {
  slug: string;
  name: string;
  heroHeadline: string;
  heroSub: string;
  painPoints: { title: string; icon: typeof ShoppingCart }[];
  solutions: { title: string; description: string; icon: typeof Brain }[];
  eaaRelevance: string;
  cta: string;
  sampleFinding: {
    severity: string;
    wcag: string;
    description: string;
    testerResult: string;
  };
}

export const industries: Record<string, IndustryData> = {
  ecommerce: {
    slug: "ecommerce",
    name: "E-Commerce",
    heroHeadline: "Accessibility Testing for E-Commerce",
    heroSub:
      "67% of shopping carts are abandoned. How many of those are because your checkout is inaccessible?",
    painPoints: [
      { title: "Complex checkout flows", icon: ShoppingCart },
      { title: "Form validation nightmares", icon: FormInput },
      { title: "Mobile responsiveness gaps", icon: Smartphone },
      { title: "Product filtering confusion", icon: BarChart3 },
    ],
    solutions: [
      {
        title: "End-to-End Purchase Flow Testing",
        description:
          "ND testers navigate purchase flows end-to-end, identifying friction points that automated tools miss entirely.",
        icon: Brain,
      },
      {
        title: "Frustration Detection at Form Fields",
        description:
          "Facial analysis captures exact moments of frustration at specific form fields, revealing which inputs cause abandonment.",
        icon: ScanFace,
      },
      {
        title: "Abandonment Pattern Analysis",
        description:
          "Behaviour tracking shows exactly where users abandon carts, with heatmaps and rage-click data to pinpoint problems.",
        icon: MousePointerClick,
      },
    ],
    eaaRelevance:
      "E-commerce is explicitly covered under the European Accessibility Act. All online shops selling in EU markets must comply by June 2025.",
    cta: "Get Your E-Commerce Audit",
    sampleFinding: {
      severity: "Critical",
      wcag: "WCAG 4.1.2",
      description: "Button in checkout flow has no accessible label",
      testerResult: "3 out of 5 testers could not complete purchase",
    },
  },
  "financial-services": {
    slug: "financial-services",
    name: "Financial Services",
    heroHeadline: "Accessibility Testing for Financial Services",
    heroSub:
      "When users can\u2019t navigate your banking portal, they don\u2019t just leave \u2014 they lose trust.",
    painPoints: [
      { title: "Complex multi-step forms", icon: FormInput },
      { title: "Security friction vs usability", icon: Lock },
      { title: "Data-heavy dashboards", icon: BarChart3 },
      { title: "Regulatory compliance burden", icon: FileText },
    ],
    solutions: [
      {
        title: "Cognitive Overload Detection",
        description:
          "ND testers expose cognitive overload in financial workflows where information density overwhelms users.",
        icon: Brain,
      },
      {
        title: "Anxiety & Confusion Tracking",
        description:
          "Emotion tracking reveals anxiety and confusion in sensitive financial flows like transfers and account setup.",
        icon: ScanFace,
      },
      {
        title: "Multi-Step Form Analysis",
        description:
          "Behaviour tracking identifies where users hesitate, backtrack, or abandon complex financial processes.",
        icon: MousePointerClick,
      },
    ],
    eaaRelevance:
      "Banking and financial services are priority sectors under the European Accessibility Act with strict compliance requirements.",
    cta: "Get Your Financial Services Audit",
    sampleFinding: {
      severity: "Critical",
      wcag: "WCAG 3.3.1",
      description:
        "Transfer confirmation page lacks clear error identification",
      testerResult:
        "4 out of 5 testers experienced confusion during funds transfer",
    },
  },
  insurance: {
    slug: "insurance",
    name: "Insurance",
    heroHeadline: "Accessibility Testing for Insurance Providers",
    heroSub:
      "Claims processes are stressful enough. Don\u2019t make your digital experience the problem.",
    painPoints: [
      { title: "Jargon-heavy content", icon: FileText },
      { title: "Complex claims flows", icon: FormInput },
      { title: "Confusing policy comparisons", icon: BarChart3 },
      { title: "Poor mobile experiences", icon: Smartphone },
    ],
    solutions: [
      {
        title: "Cognitive Load Peak Detection",
        description:
          "ND testers flag exactly where cognitive load peaks in claims and policy selection journeys.",
        icon: Brain,
      },
      {
        title: "Confusing Language Analysis",
        description:
          "Transcript analysis catches confusing language patterns and jargon that block understanding.",
        icon: ScanFace,
      },
      {
        title: "Navigation Pattern Tracking",
        description:
          "Behaviour data reveals where users get lost in complex policy comparison and claims submission flows.",
        icon: MousePointerClick,
      },
    ],
    eaaRelevance:
      "Insurance services fall under the European Accessibility Act, requiring accessible digital products for EU customers.",
    cta: "Get Your Insurance Audit",
    sampleFinding: {
      severity: "Major",
      wcag: "WCAG 3.1.5",
      description:
        "Policy comparison table uses reading level above recommended threshold",
      testerResult:
        "All 5 testers struggled to compare policy options effectively",
    },
  },
  saas: {
    slug: "saas",
    name: "SaaS & Technology",
    heroHeadline: "Accessibility Testing for SaaS Products",
    heroSub:
      "Your product ships fast. Can your QA keep up?",
    painPoints: [
      { title: "Rapid release cycles", icon: Gauge },
      { title: "Complex onboarding flows", icon: FormInput },
      { title: "Feature-dense UIs", icon: Cpu },
      { title: "Diverse user bases", icon: Users },
    ],
    solutions: [
      {
        title: "Complex UI Issue Detection",
        description:
          "ND testers catch what automated tools miss in complex UIs \u2014 from confusing navigation to unclear feature discovery.",
        icon: Brain,
      },
      {
        title: "Onboarding Friction Analysis",
        description:
          "Facial expression and behaviour data reveals exactly where new users get confused during onboarding.",
        icon: ScanFace,
      },
      {
        title: "Agile-Speed Testing",
        description:
          "AI-powered analysis speed-matches agile release cycles, delivering reports within 48 hours of testing.",
        icon: MousePointerClick,
      },
    ],
    eaaRelevance:
      "SaaS products serving EU customers must ensure accessibility compliance under the European Accessibility Act.",
    cta: "Get Your SaaS Audit",
    sampleFinding: {
      severity: "Major",
      wcag: "WCAG 2.4.7",
      description: "Focus indicator missing on key navigation elements",
      testerResult:
        "3 out of 5 testers lost their place navigating the dashboard",
    },
  },
  healthcare: {
    slug: "healthcare",
    name: "Healthcare",
    heroHeadline: "Accessibility Testing for Healthcare",
    heroSub:
      "Patient portals should reduce stress, not create it.",
    painPoints: [
      { title: "Appointment booking confusion", icon: FormInput },
      { title: "Prescription management complexity", icon: FileText },
      { title: "Sensitive health data forms", icon: Lock },
      { title: "Elderly / diverse user base", icon: Users },
    ],
    solutions: [
      {
        title: "Patient Diversity Testing",
        description:
          "ND testers represent the cognitive diversity of your patient population, ensuring portals work for everyone.",
        icon: Brain,
      },
      {
        title: "Stress Detection in Health Flows",
        description:
          "Emotion tracking shows stress and anxiety levels during sensitive healthcare interactions like booking and results.",
        icon: ScanFace,
      },
      {
        title: "Form Completion Analysis",
        description:
          "Behaviour tracking reveals where patients struggle with medical forms, appointment flows, and prescription management.",
        icon: MousePointerClick,
      },
    ],
    eaaRelevance:
      "Healthcare portals must be accessible to serve diverse patient populations, with increasing regulatory pressure across the EU.",
    cta: "Get Your Healthcare Audit",
    sampleFinding: {
      severity: "Critical",
      wcag: "WCAG 1.3.1",
      description:
        "Appointment booking form fields lack programmatic labels",
      testerResult:
        "4 out of 5 testers could not complete appointment booking",
    },
  },
  government: {
    slug: "government",
    name: "Government & Public Sector",
    heroHeadline: "Accessibility Testing for Government Services",
    heroSub:
      "Public services must work for every citizen. No exceptions.",
    painPoints: [
      { title: "Mandatory compliance requirements", icon: Shield },
      { title: "Diverse citizen demographics", icon: Users },
      { title: "Complex form submissions", icon: FormInput },
      { title: "Multi-language support", icon: Languages },
    ],
    solutions: [
      {
        title: "Inclusivity Validation",
        description:
          "ND testers validate inclusivity for the full range of citizens, ensuring services work for diverse cognitive profiles.",
        icon: Brain,
      },
      {
        title: "Citizen Experience Tracking",
        description:
          "Emotion and behaviour data shows how citizens experience government digital services in real time.",
        icon: ScanFace,
      },
      {
        title: "WCAG Compliance Mapping",
        description:
          "Every issue is automatically mapped to WCAG 2.2 criteria, ensuring legal compliance documentation.",
        icon: MousePointerClick,
      },
    ],
    eaaRelevance:
      "Government services have mandatory accessibility requirements under both the European Accessibility Act and existing public sector accessibility directives.",
    cta: "Get Your Public Sector Audit",
    sampleFinding: {
      severity: "Critical",
      wcag: "WCAG 2.1.1",
      description:
        "Benefits application form not operable via keyboard alone",
      testerResult:
        "2 out of 5 testers could not submit the application without a mouse",
    },
  },
};

export const industryOrder = [
  "ecommerce",
  "financial-services",
  "insurance",
  "saas",
  "healthcare",
  "government",
];
