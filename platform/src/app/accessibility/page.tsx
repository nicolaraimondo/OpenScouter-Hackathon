import { Navigation } from "@/components/marketing/navigation";
import { Footer } from "@/components/marketing/footer";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Accessibility Statement | OpenScouter",
  description:
    "OpenScouter is committed to WCAG 2.2 AA compliance and designing for neurodivergent users.",
};

export default function AccessibilityPage() {
  return (
    <main id="main-content" className="min-h-screen bg-background">
      <Navigation />

      <section className="px-6 pt-32 pb-20 md:px-12 md:pt-40 md:pb-28">
        <div className="max-w-content mx-auto max-w-prose">
          <h1 className="text-h1 font-heading text-foreground mb-8">
            Accessibility Statement
          </h1>

          <div className="space-y-6 text-body text-medium-grey leading-relaxed">
            <p>
              OpenScouter is committed to ensuring digital accessibility for
              people of all abilities. We are continually improving the user
              experience for everyone and applying the relevant accessibility
              standards.
            </p>

            <h2 className="text-h3 font-heading text-foreground mt-10">
              Our Commitment
            </h2>
            <p>
              We strive to conform to the Web Content Accessibility Guidelines
              (WCAG) 2.2 at Level AA. These guidelines explain how to make web
              content more accessible for people with disabilities and more
              user-friendly for everyone.
            </p>

            <h2 className="text-h3 font-heading text-foreground mt-10">
              Neurodivergent-Friendly Design
            </h2>
            <p>
              As a platform that champions neurodivergent testing, we practice
              what we preach. Our site is designed with neurodivergent users in
              mind:
            </p>
            <ul className="list-disc pl-6 space-y-2">
              <li>
                <strong>Atkinson Hyperlegible font</strong> — specifically
                designed for maximum readability
              </li>
              <li>
                <strong>High contrast ratios</strong> — meeting WCAG AAA (7:1)
                for body text
              </li>
              <li>
                <strong>Reduced motion support</strong> — all animations respect
                the <code>prefers-reduced-motion</code> media query
              </li>
              <li>
                <strong>Keyboard navigability</strong> — full keyboard access
                throughout the site with visible focus indicators
              </li>
              <li>
                <strong>Generous whitespace</strong> — clear visual hierarchy
                and comfortable reading experience
              </li>
              <li>
                <strong>No auto-playing animations</strong> — all motion is
                triggered by scroll or interaction
              </li>
            </ul>

            <h2 className="text-h3 font-heading text-foreground mt-10">
              Technical Measures
            </h2>
            <ul className="list-disc pl-6 space-y-2">
              <li>Semantic HTML throughout</li>
              <li>Skip-to-content link as the first focusable element</li>
              <li>
                All images and icons include appropriate alternative text
              </li>
              <li>ARIA attributes where necessary for dynamic content</li>
              <li>Responsive design that works at 200% zoom without horizontal scrolling</li>
              <li>Clear, descriptive link text (no &quot;click here&quot; links)</li>
            </ul>

            <h2 className="text-h3 font-heading text-foreground mt-10">
              Reporting Issues
            </h2>
            <p>
              We welcome your feedback on the accessibility of OpenScouter. If
              you encounter accessibility barriers on any part of our website,
              please contact us:
            </p>
            <ul className="list-disc pl-6 space-y-2">
              <li>
                Email:{" "}
                <a
                  href="mailto:accessibility@openscouter.com"
                  className="text-teal underline hover:text-teal/80"
                >
                  accessibility@openscouter.com
                </a>
              </li>
            </ul>
            <p>
              We try to respond to accessibility feedback within 3 business
              days.
            </p>

            <h2 className="text-h3 font-heading text-foreground mt-10">
              Continuous Improvement
            </h2>
            <p>
              We are committed to continuously improving the accessibility of
              our platform. This statement was last updated on March 2026.
            </p>
          </div>
        </div>
      </section>

      <Footer />
    </main>
  );
}
