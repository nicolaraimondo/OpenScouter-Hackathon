import Link from "next/link";
import { Navigation } from "@/components/marketing/navigation";
import { Footer } from "@/components/marketing/footer";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Contact | OpenScouter",
  description:
    "Get in touch with the OpenScouter team for enquiries, partnerships, or accessibility feedback.",
};

export default function ContactPage() {
  return (
    <main id="main-content" className="min-h-screen bg-background">
      <Navigation />

      <section className="px-6 pt-32 pb-20 md:px-12 md:pt-40 md:pb-28">
        <div className="max-w-content mx-auto max-w-prose">
          <h1 className="text-h1 font-heading text-foreground mb-8">
            Get in Touch
          </h1>

          <div className="space-y-6 text-body text-medium-grey leading-relaxed">
            <p>
              Whether you have a question about the platform, want to explore a
              partnership, or need help with accessibility&mdash;we&apos;d love
              to hear from you.
            </p>

            <h2 className="text-h3 font-heading text-foreground mt-10">
              General Enquiries
            </h2>
            <p>
              For questions about OpenScouter, pricing, or partnerships:
            </p>
            <p>
              <a
                href="mailto:hello@openscouter.com"
                className="text-teal underline hover:text-teal/80"
              >
                hello@openscouter.com
              </a>
            </p>

            <h2 className="text-h3 font-heading text-foreground mt-10">
              Accessibility Feedback
            </h2>
            <p>
              Found an accessibility barrier on our site? We take this
              seriously and aim to respond within 3 business days:
            </p>
            <p>
              <a
                href="mailto:accessibility@openscouter.com"
                className="text-teal underline hover:text-teal/80"
              >
                accessibility@openscouter.com
              </a>
            </p>

            <h2 className="text-h3 font-heading text-foreground mt-10">
              For Testers
            </h2>
            <p>
              Interested in becoming a tester? Learn more on our{" "}
              <Link
                href="/for-testers"
                className="text-teal underline hover:text-teal/80"
              >
                For Testers
              </Link>{" "}
              page, or{" "}
              <Link
                href="/register"
                className="text-teal underline hover:text-teal/80"
              >
                sign up
              </Link>{" "}
              to get started. Once registered, you&apos;ll connect via Telegram
              to receive job offers directly.
            </p>

            <h2 className="text-h3 font-heading text-foreground mt-10">
              Location
            </h2>
            <p>
              Imperial College London<br />
              South Kensington Campus<br />
              London SW7 2AZ, United Kingdom
            </p>
          </div>
        </div>
      </section>

      <Footer />
    </main>
  );
}
