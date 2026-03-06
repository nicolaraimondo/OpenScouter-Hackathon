import { Navigation } from "@/components/marketing/navigation";
import { Footer } from "@/components/marketing/footer";
import { TesterHero } from "@/components/marketing/for-testers/hero";
import { TesterStatsRow } from "@/components/marketing/for-testers/stats-row";
import { TesterBenefits } from "@/components/marketing/for-testers/benefits";
import { TesterHowItWorks } from "@/components/marketing/for-testers/how-it-works";
import { TesterRequirements } from "@/components/marketing/for-testers/requirements";
import { TesterTelegramPreview } from "@/components/marketing/for-testers/telegram-preview";
import { TesterTestimonials } from "@/components/marketing/for-testers/tester-testimonials";
import { TesterCtaBanner } from "@/components/marketing/for-testers/cta-banner";

export const metadata = {
  title: "Become a Tester | OpenScouter",
  description:
    "Get paid to test websites as a neurodivergent expert. Flexible hours, fair pay, and meaningful work.",
};

export default function ForTestersPage() {
  return (
    <div className="min-h-screen bg-background">
      <Navigation />
      <TesterHero />
      <TesterStatsRow />
      <TesterBenefits />
      <TesterHowItWorks />
      <TesterRequirements />
      <TesterTelegramPreview />
      <TesterTestimonials />
      <TesterCtaBanner />
      <Footer />
    </div>
  );
}
