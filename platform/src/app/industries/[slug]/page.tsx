import { notFound } from "next/navigation";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Navigation } from "@/components/marketing/navigation";
import { Footer } from "@/components/marketing/footer";
import { industries, industryOrder } from "@/data/industries";
import { ArrowRight, AlertTriangle } from "lucide-react";

export function generateStaticParams() {
  return industryOrder.map((slug) => ({ slug }));
}

export function generateMetadata({ params }: { params: { slug: string } }) {
  const data = industries[params.slug];
  if (!data) return {};
  return {
    title: `${data.heroHeadline} | OpenScouter`,
    description: data.heroSub,
  };
}

export default function IndustryPage({
  params,
}: {
  params: { slug: string };
}) {
  const data = industries[params.slug];
  if (!data) notFound();

  return (
    <div className="min-h-screen bg-background">
      <Navigation />

      {/* Hero */}
      <section className="bg-deep-navy px-6 pt-32 pb-20 md:px-12 md:pt-40 md:pb-28">
        <div className="max-w-content mx-auto max-w-3xl">
          <p className="text-teal text-sm font-medium mb-3 uppercase tracking-wider">
            {data.name}
          </p>
          <h1 className="text-h1 md:text-hero font-heading text-white">
            {data.heroHeadline}
          </h1>
          <p className="mt-4 text-body-lg text-white/70 max-w-prose">
            {data.heroSub}
          </p>
          <div className="mt-8">
            <Link href="/demo">
              <Button
                size="lg"
                className="bg-teal hover:bg-teal/90 text-white gap-2"
              >
                {data.cta}
                <ArrowRight className="h-4 w-4" />
              </Button>
            </Link>
          </div>
        </div>
      </section>

      {/* Key Challenges */}
      <section className="px-6 py-section md:px-12">
        <div className="max-w-content mx-auto">
          <h2 className="text-h2 font-heading text-foreground text-center mb-12">
            Key Challenges
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {data.painPoints.map((point) => (
              <div
                key={point.title}
                className="p-6 bg-white rounded-lg shadow-sm border border-light-grey text-center"
              >
                <point.icon className="h-8 w-8 text-teal mx-auto mb-3" />
                <p className="text-sm font-semibold text-foreground">
                  {point.title}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* How OpenScouter Helps */}
      <section className="px-6 py-section md:px-12 bg-off-white">
        <div className="max-w-content mx-auto">
          <h2 className="text-h2 font-heading text-foreground text-center mb-12">
            How OpenScouter Helps
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {data.solutions.map((solution) => (
              <div
                key={solution.title}
                className="p-6 bg-white rounded-lg shadow-sm border-l-[3px] border-teal"
              >
                <solution.icon className="h-6 w-6 text-teal mb-3" />
                <h3 className="text-base font-semibold font-heading text-foreground mb-2">
                  {solution.title}
                </h3>
                <p className="text-sm text-medium-grey leading-relaxed">
                  {solution.description}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Regulatory Context */}
      <section className="px-6 py-12 md:px-12">
        <div className="max-w-content mx-auto max-w-3xl">
          <div className="flex items-start gap-3 p-6 bg-coral/5 rounded-lg border-l-[3px] border-coral">
            <AlertTriangle className="h-5 w-5 text-coral shrink-0 mt-0.5" />
            <div>
              <h3 className="text-base font-semibold font-heading text-foreground mb-1">
                Regulatory Context
              </h3>
              <p className="text-sm text-medium-grey leading-relaxed">
                {data.eaaRelevance}
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Sample Finding */}
      <section className="px-6 py-section md:px-12 bg-off-white">
        <div className="max-w-content mx-auto max-w-3xl">
          <h2 className="text-h2 font-heading text-foreground text-center mb-8">
            Sample Finding
          </h2>
          <div className="p-6 bg-white rounded-lg shadow-sm border border-light-grey">
            <div className="flex flex-wrap items-center gap-2 mb-3">
              <span className="px-2 py-0.5 rounded-full bg-coral/20 text-coral text-xs font-semibold">
                {data.sampleFinding.severity}
              </span>
              <span className="px-2 py-0.5 rounded-full bg-teal/10 text-teal text-xs font-medium">
                {data.sampleFinding.wcag}
              </span>
            </div>
            <p className="text-base text-foreground font-medium mb-2">
              {data.sampleFinding.description}
            </p>
            <p className="text-sm text-medium-grey">
              {data.sampleFinding.testerResult}
            </p>
          </div>
        </div>
      </section>

      {/* CTA Banner */}
      <section className="px-6 py-section md:px-12 bg-deep-navy">
        <div className="max-w-content mx-auto text-center">
          <h2 className="text-h2 font-heading text-white mb-4">
            Ready to audit your {data.name.toLowerCase()} platform?
          </h2>
          <Link href="/demo">
            <Button
              size="lg"
              className="bg-teal hover:bg-teal/90 text-white gap-2"
            >
              {data.cta}
              <ArrowRight className="h-4 w-4" />
            </Button>
          </Link>
        </div>
      </section>

      <Footer />
    </div>
  );
}
