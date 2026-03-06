import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Navigation } from "@/components/marketing/navigation";
import { Footer } from "@/components/marketing/footer";
import {
  ArrowRight,
  ScanLine,
  Zap,
  Globe,
  Brain,
  TrendingUp,
  Users,
  DollarSign,
  BarChart3,
  ShieldAlert,
  Scale,
  ScanFace,
  MousePointerClick,
  FileBarChart,
} from "lucide-react";

export const metadata = {
  title: "Research | OpenScouter",
  description:
    "The science behind neurodivergent accessibility testing. Research-backed evidence for why ND testers find usability issues others miss.",
};

/* ─── Data ─── */

const evidenceCards = [
  {
    icon: ScanLine,
    title: "Heightened Pattern Recognition",
    body: "A 2018 study in the Journal of Attention Disorders found adults with ADHD outperformed neurotypical controls on certain pattern recognition tasks. Researchers linked this to increased neural variability in ADHD brains, which may help detect subtle inconsistencies and relationships that others overlook.",
    source: "Journal of Attention Disorders, 2018",
  },
  {
    icon: Brain,
    title: "Cognitive Load as an Early Warning System",
    body: "A 2024 scoping review in the European Journal of Neuroscience examined cognitive load across ADHD, autism, and dyslexia. The findings show that neurodivergent individuals experience measurably higher cognitive load from poorly designed interfaces — making them natural detectors of UX friction that neurotypical users subconsciously compensate for.",
    source: "Le Cunff et al., European Journal of Neuroscience, 2024",
  },
  {
    icon: Zap,
    title: "The Canary Effect",
    body: "Like canaries whose sensitive metabolism detected danger before miners could, neurodivergent users experience usability breakdowns at lower thresholds. What causes mild friction for a typical user causes a total breakdown for a neurodivergent tester — revealing problems before they reach your mainstream audience.",
    source: "British Psychological Society, 2025",
  },
  {
    icon: Globe,
    title: "The Curb-Cut Effect in Digital",
    body: "Wheelchair ramps benefit parents with pushchairs and delivery workers. The same principle applies digitally: interfaces optimised for cognitive accessibility consistently outperform on conversion, engagement, and satisfaction for all users. Designing for the edges improves the centre.",
    source: "W3C Cognitive Accessibility Guidelines",
  },
  {
    icon: Users,
    title: "Scale of Neurodivergence",
    body: "Between 15 and 20 percent of the global population is neurodivergent. That includes ADHD, dyslexia, autism, dyspraxia, dyscalculia, and Tourette's. If your product doesn't work for neurodivergent users, it doesn't work for up to one in five of your customers.",
    source: "Doyle, 2020; WHO estimates",
  },
];

const businessStats = [
  {
    icon: DollarSign,
    value: "$100",
    label: "return per $1 invested",
    detail: "in accessibility improvements",
    source: "Forrester, 2024",
  },
  {
    icon: TrendingUp,
    value: "15%",
    label: "higher sales",
    detail: "on accessible e-commerce sites",
    source: "W3C Business Case",
  },
  {
    icon: BarChart3,
    value: "30%",
    label: "lower bounce rates",
    detail: "after accessibility improvements",
    source: "CNET case study",
  },
  {
    icon: Users,
    value: "$13T",
    label: "market opportunity",
    detail: "people with disabilities + families",
    source: "Return on Disability, 2024",
  },
];

const platformConnections = [
  {
    icon: ScanFace,
    title: "Emotion Detection",
    research: "Cognitive load research",
    description:
      "Smart analysis tracks micro-expressions in real time \u2014 frustration, confusion, delight \u2014 giving you emotion data that maps directly to the cognitive load findings.",
  },
  {
    icon: MousePointerClick,
    title: "Behaviour Tracking",
    research: "Pattern recognition studies",
    description:
      "Rage clicks, erratic scrolling, navigation loops. The same heightened sensitivity that makes ND testers effective also produces distinctive behavioural signals we capture and analyse.",
  },
  {
    icon: FileBarChart,
    title: "Smart Reports",
    research: "Curb-cut effect + WCAG",
    description:
      "Every issue is mapped to WCAG 2.2 criteria and prioritised by severity. Fix what ND testers flag and you improve the experience for all users.",
  },
];

/* ─── Components ─── */

function FrictionPyramid() {
  return (
    <div className="flex flex-col items-center gap-6">
      <p className="text-sm font-medium text-medium-grey uppercase tracking-wider">
        The Friction Detection Pyramid
      </p>
      <div className="relative w-full max-w-sm mx-auto">
        <div className="flex flex-col items-center gap-3">
          <div className="w-[45%] py-4 px-3 rounded-lg bg-teal/10 border border-teal/30 text-center">
            <p className="text-sm font-semibold text-teal">
              Neurodivergent Users
            </p>
            <p className="text-xs text-teal/70 mt-0.5">
              Detect friction first
            </p>
          </div>
          <svg
            width="20"
            height="20"
            viewBox="0 0 20 20"
            className="text-medium-grey/40"
            aria-hidden="true"
          >
            <path
              d="M10 0 L10 14 M5 10 L10 16 L15 10"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
            />
          </svg>
          <div className="w-[65%] py-4 px-3 rounded-lg bg-coral/10 border border-coral/30 text-center">
            <p className="text-sm font-semibold text-coral">Power Users</p>
            <p className="text-xs text-coral/70 mt-0.5">
              Notice issues eventually
            </p>
          </div>
          <svg
            width="20"
            height="20"
            viewBox="0 0 20 20"
            className="text-medium-grey/40"
            aria-hidden="true"
          >
            <path
              d="M10 0 L10 14 M5 10 L10 16 L15 10"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
            />
          </svg>
          <div className="w-[85%] py-4 px-3 rounded-lg bg-medium-grey/10 border border-medium-grey/30 text-center">
            <p className="text-sm font-semibold text-medium-grey">
              Mainstream Users
            </p>
            <p className="text-xs text-medium-grey/60 mt-0.5">
              Bounce silently
            </p>
          </div>
        </div>
      </div>
      <div className="mt-4 p-5 border-l-4 border-coral bg-coral/5 rounded-r-lg max-w-sm">
        <p className="text-sm text-foreground leading-relaxed">
          <strong>The bottom line:</strong> If a neurodivergent tester can
          complete your checkout flow without friction, your mainstream users
          will breeze through it.
        </p>
      </div>
    </div>
  );
}

/* ─── Page ─── */

export default function ResearchPage() {
  return (
    <main id="main-content" className="min-h-screen bg-background">
      <Navigation />

      {/* 1. Hero */}
      <section className="bg-deep-navy px-6 pt-32 pb-20 md:px-12 md:pt-40 md:pb-28">
        <div className="max-w-content mx-auto max-w-3xl">
          <p className="text-teal text-sm font-medium mb-3 uppercase tracking-wider">
            Research & Evidence
          </p>
          <h1 className="text-h1 md:text-hero font-heading text-white">
            Building the case for accessibility budget? Here&apos;s the evidence your VP needs.
          </h1>
          <p className="mt-4 text-body-lg text-white/70 max-w-prose">
            Neurodivergent users experience usability friction earlier and more
            intensely than neurotypical users. That makes them the most effective
            early-warning system for bad UX. Every stat below is screenshottable
            and ready to drop into your next budget proposal.
          </p>
          <div className="mt-8">
            <a href="#evidence">
              <Button
                size="lg"
                className="bg-teal hover:bg-teal/90 text-white gap-2"
              >
                Read the Evidence
                <ArrowRight className="h-4 w-4" />
              </Button>
            </a>
          </div>
        </div>
      </section>

      {/* 2. The Canary Thesis */}
      <section className="px-6 py-section md:px-12 bg-off-white">
        <div className="max-w-content mx-auto">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 lg:gap-16 items-center">
            <div>
              <h2 className="text-h2 font-heading text-foreground mb-6">
                The Canary in the Coal Mine
              </h2>
              <div className="space-y-4 text-medium-grey leading-relaxed">
                <p>
                  Coal miners used canaries to detect toxic gases. The birds&apos;
                  faster metabolism meant they reacted to danger before humans
                  could sense it. The same principle applies to digital products.
                </p>
                <p>
                  Neurodivergent individuals process information differently.
                  People with ADHD may notice inconsistencies in navigation that
                  others gloss over. Autistic users may be disrupted by subtle
                  layout violations that neurotypical users subconsciously
                  compensate for. Dyslexic users will immediately feel the pain
                  of poor typography and low-contrast text.
                </p>
                <p>
                  These aren&apos;t edge cases. They&apos;re early signals. If
                  your product causes friction for a neurodivergent tester, it&apos;s
                  causing friction for a much larger share of your audience —
                  they&apos;re just not telling you.
                </p>
              </div>
            </div>
            <div className="flex items-center justify-center">
              <FrictionPyramid />
            </div>
          </div>
        </div>
      </section>

      {/* 3. Research Evidence */}
      <section id="evidence" className="px-6 py-section md:px-12">
        <div className="max-w-content mx-auto">
          <div className="text-center max-w-prose mx-auto mb-12">
            <h2 className="text-h2 font-heading text-foreground mb-4">
              What the Research Shows
            </h2>
            <p className="text-medium-grey">
              Peer-reviewed studies and established guidelines that support the
              neurodivergent testing model.
            </p>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {evidenceCards.map((card) => (
              <div
                key={card.title}
                className="p-6 bg-white rounded-lg border-l-[3px] border-teal shadow-sm"
              >
                <div className="flex items-start gap-3 mb-3">
                  <card.icon className="h-5 w-5 text-teal shrink-0 mt-0.5" />
                  <h3 className="text-lg font-semibold text-foreground font-heading">
                    {card.title}
                  </h3>
                </div>
                <p className="text-sm text-medium-grey leading-relaxed">
                  {card.body}
                </p>
                <p className="mt-3 text-xs text-medium-grey/60 italic">
                  {card.source}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 4. Business Impact */}
      <section className="px-6 py-section md:px-12 bg-deep-navy">
        <div className="max-w-content mx-auto">
          <div className="text-center max-w-prose mx-auto mb-12">
            <h2 className="text-h2 font-heading text-white mb-4">
              The slide that gets your accessibility budget renewed
            </h2>
            <p className="text-white/60">
              Accessibility isn&apos;t just the right thing to do. These are the
              numbers that convince finance teams.
            </p>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {businessStats.map((stat) => (
              <div
                key={stat.label}
                className="p-6 rounded-lg bg-white/5 border border-white/10 text-center"
              >
                <stat.icon className="h-6 w-6 text-teal mx-auto mb-3" />
                <p className="text-3xl font-bold text-white font-heading">
                  {stat.value}
                </p>
                <p className="text-sm text-white/80 mt-1">{stat.label}</p>
                <p className="text-xs text-white/60 mt-1">{stat.detail}</p>
                <p className="text-xs text-white/30 mt-2 italic">
                  {stat.source}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 5. EAA Compliance */}
      <section className="px-6 py-section md:px-12 bg-off-white">
        <div className="max-w-content mx-auto">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 items-center">
            <div>
              <div className="flex items-center gap-2 mb-4">
                <Scale className="h-5 w-5 text-coral" />
                <p className="text-coral text-sm font-medium uppercase tracking-wider">
                  Regulatory Context
                </p>
              </div>
              <h2 className="text-h2 font-heading text-foreground mb-6">
                The European Accessibility Act Is Now Enforceable
              </h2>
              <div className="space-y-4 text-medium-grey leading-relaxed">
                <p>
                  As of June 28, 2025, the European Accessibility Act (EAA) is
                  enforceable across all EU member states. Any business selling
                  digital products or services to EU consumers must comply —
                  regardless of where the company is headquartered.
                </p>
                <p>
                  The EAA requires websites, mobile apps, and digital tools to
                  meet WCAG-aligned accessibility standards. Non-compliance
                  penalties vary by country, but they are significant.
                </p>
              </div>
            </div>
            <div className="space-y-4">
              <div className="p-5 rounded-lg border border-coral/20 bg-coral/5">
                <div className="flex items-start gap-3">
                  <ShieldAlert className="h-5 w-5 text-coral shrink-0 mt-0.5" />
                  <div>
                    <p className="text-sm font-semibold text-foreground">
                      Fines up to €3 million
                    </p>
                    <p className="text-xs text-medium-grey mt-1">
                      Germany: up to €500K. France: €5K–€250K. Spain: €5K–€300K.
                      Products can be removed from market.
                    </p>
                  </div>
                </div>
              </div>
              <div className="p-5 rounded-lg border border-coral/20 bg-coral/5">
                <div className="flex items-start gap-3">
                  <ShieldAlert className="h-5 w-5 text-coral shrink-0 mt-0.5" />
                  <div>
                    <p className="text-sm font-semibold text-foreground">
                      75% of top online shops non-compliant
                    </p>
                    <p className="text-xs text-medium-grey mt-1">
                      A German study of the most-visited online shops found
                      three-quarters were not accessible. An Irish survey found
                      72% of household-name brands failed.
                    </p>
                  </div>
                </div>
              </div>
              <div className="p-5 rounded-lg border border-coral/20 bg-coral/5">
                <div className="flex items-start gap-3">
                  <ShieldAlert className="h-5 w-5 text-coral shrink-0 mt-0.5" />
                  <div>
                    <p className="text-sm font-semibold text-foreground">
                      ADA lawsuits up 37% in 2025
                    </p>
                    <p className="text-xs text-medium-grey mt-1">
                      Over 2,000 ADA web accessibility cases filed in the first
                      half of 2025 alone. Average settlements range from $5K to
                      $350K+ for enterprises.
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 6. How OpenScouter Uses This */}
      <section className="px-6 py-section md:px-12">
        <div className="max-w-content mx-auto">
          <div className="text-center max-w-prose mx-auto mb-12">
            <h2 className="text-h2 font-heading text-foreground mb-4">
              How this research becomes your competitive advantage
            </h2>
            <p className="text-medium-grey">
              Every feature is designed to capture and quantify the signals that
              neurodivergent testers naturally produce &mdash; so you see
              what&apos;s broken before your users leave.
            </p>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {platformConnections.map((item) => (
              <div
                key={item.title}
                className="p-6 bg-white rounded-lg shadow-sm border-l-[3px] border-teal"
              >
                <item.icon className="h-6 w-6 text-teal mb-3" />
                <h3 className="text-base font-semibold font-heading text-foreground mb-1">
                  {item.title}
                </h3>
                <p className="text-xs text-teal font-medium mb-2">
                  Built on: {item.research}
                </p>
                <p className="text-sm text-medium-grey leading-relaxed">
                  {item.description}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 7. CTA Banner */}
      <section className="px-6 py-section md:px-12 bg-deep-navy">
        <div className="max-w-content mx-auto text-center">
          <h2 className="text-h2 font-heading text-white mb-4">
            See the research in action
          </h2>
          <p className="text-white/60 mb-8 max-w-xl mx-auto">
            See how neurodivergent testers and smart analysis surface the
            usability issues your current tools miss. Your first report in 48
            hours.
          </p>
          <div className="flex flex-wrap justify-center gap-4">
            <Link href="/demo">
              <Button
                size="lg"
                className="bg-teal hover:bg-teal/90 text-white gap-2"
              >
                Book a Demo
                <ArrowRight className="h-4 w-4" />
              </Button>
            </Link>
            <Link href="/for-testers">
              <Button
                size="lg"
                variant="outline"
                className="border-white/30 text-white hover:bg-white/10"
              >
                Join as a Tester
              </Button>
            </Link>
          </div>
        </div>
      </section>

      <Footer />
    </main>
  );
}
