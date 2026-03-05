import { notFound } from "next/navigation";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Navigation } from "@/components/marketing/navigation";
import { Footer } from "@/components/marketing/footer";
import {
  platformFeatures,
  platformFeatureOrder,
} from "@/data/platform-features";
import { ArrowRight, CheckCircle } from "lucide-react";

export function generateStaticParams() {
  return platformFeatureOrder.map((slug) => ({ slug }));
}

export function generateMetadata({ params }: { params: { slug: string } }) {
  const data = platformFeatures[params.slug];
  if (!data) return {};
  return {
    title: `${data.name} | OpenScouter`,
    description: data.heroSub,
  };
}

export default function PlatformFeaturePage({
  params,
}: {
  params: { slug: string };
}) {
  const data = platformFeatures[params.slug];
  if (!data) notFound();

  const Icon = data.icon;

  return (
    <div className="min-h-screen bg-background">
      <Navigation />

      {/* Hero */}
      <section className="bg-deep-navy px-6 pt-32 pb-20 md:px-12 md:pt-40 md:pb-28">
        <div className="max-w-content mx-auto max-w-3xl">
          <div className="flex items-center gap-3 mb-4">
            <Icon className="h-6 w-6 text-teal" />
            <p className="text-teal text-sm font-medium uppercase tracking-wider">
              Platform
            </p>
          </div>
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
                Book a Demo
                <ArrowRight className="h-4 w-4" />
              </Button>
            </Link>
          </div>
        </div>
      </section>

      {/* Description */}
      <section className="px-6 py-section md:px-12">
        <div className="max-w-content mx-auto max-w-prose">
          {data.description.map((p, i) => (
            <p
              key={i}
              className="text-body text-medium-grey leading-relaxed mb-4"
            >
              {p}
            </p>
          ))}
        </div>
      </section>

      {/* Features */}
      <section className="px-6 py-section md:px-12 bg-off-white">
        <div className="max-w-content mx-auto">
          <h2 className="text-h2 font-heading text-foreground text-center mb-12">
            Key Capabilities
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {data.features.map((feature) => (
              <div
                key={feature.title}
                className="p-6 bg-white rounded-lg shadow-sm border-l-[3px] border-teal"
              >
                <h3 className="text-base font-semibold font-heading text-foreground mb-2">
                  {feature.title}
                </h3>
                <p className="text-sm text-medium-grey leading-relaxed">
                  {feature.description}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* What You Get */}
      <section className="px-6 py-section md:px-12">
        <div className="max-w-content mx-auto max-w-prose">
          <h2 className="text-h2 font-heading text-foreground mb-8">
            What You Get
          </h2>
          <ul className="space-y-4">
            {data.deliverables.map((item) => (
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

      {/* CTA Banner */}
      <section className="px-6 py-section md:px-12 bg-deep-navy">
        <div className="max-w-content mx-auto text-center">
          <h2 className="text-h2 font-heading text-white mb-4">
            Ready to get started?
          </h2>
          <p className="text-white/60 mb-8 max-w-xl mx-auto">
            Book a demo to see {data.name.toLowerCase()} in action.
          </p>
          <Link href="/demo">
            <Button
              size="lg"
              className="bg-teal hover:bg-teal/90 text-white gap-2"
            >
              Book a Demo
              <ArrowRight className="h-4 w-4" />
            </Button>
          </Link>
        </div>
      </section>

      <Footer />
    </div>
  );
}
