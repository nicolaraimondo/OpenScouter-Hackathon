import Link from "next/link";

const platformLinks = [
  { label: "User Testing Tool", href: "/platform/user-testing" },
  { label: "Facial Expression Analysis", href: "/platform/facial-analysis" },
  { label: "Behaviour Tracking", href: "/platform/behaviour-tracking" },
  { label: "AI Reports", href: "/platform/ai-reports" },
  { label: "Neuro Assist Extension", href: "/platform/neuro-assist" },
];

const resourceLinks = [
  { label: "Research", href: "/research" },
  { label: "For Testers", href: "/for-testers" },
  { label: "Blog", href: "/blog" },
  {
    label: "WCAG 2.2 Guide",
    href: "https://www.w3.org/TR/WCAG22/",
    external: true,
  },
  {
    label: "EAA Overview",
    href: "https://ec.europa.eu/social/main.jsp?catId=1202",
    external: true,
  },
];

const companyLinks = [
  { label: "About", href: "/about" },
  { label: "Contact", href: "/contact" },
  { label: "Privacy Policy", href: "/privacy" },
  { label: "Accessibility Statement", href: "/accessibility" },
];

function FooterColumn({
  title,
  links,
}: {
  title: string;
  links: { label: string; href: string; external?: boolean }[];
}) {
  return (
    <div>
      <h3 className="text-sm font-semibold text-white mb-4">{title}</h3>
      <ul className="space-y-2.5">
        {links.map((link) => (
          <li key={link.label}>
            {link.external ? (
              <a
                href={link.href}
                target="_blank"
                rel="noopener noreferrer"
                className="text-sm text-white/50 hover:text-white/80 transition-colors"
              >
                {link.label}
              </a>
            ) : (
              <Link
                href={link.href}
                className="text-sm text-white/50 hover:text-white/80 transition-colors"
              >
                {link.label}
              </Link>
            )}
          </li>
        ))}
      </ul>
    </div>
  );
}

export function Footer() {
  return (
    <footer className="bg-deep-navy border-t border-white/10">
      {/* Main footer */}
      <div className="max-w-content mx-auto px-6 md:px-12 py-16">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-10">
          {/* Column 1: Brand */}
          <div>
            <div className="flex items-center gap-2 mb-3">
              <span
                className="rainbow-infinity text-2xl"
                aria-hidden="true"
              >
                ∞
              </span>
              <span className="text-lg font-heading font-semibold text-white">
                OpenScouter
              </span>
            </div>
            <p className="text-sm text-white/50 leading-relaxed mb-3">
              Accessibility testing powered by neurodivergent experts
            </p>
            <p className="text-xs text-white/30">
              Built at Imperial College London
            </p>
          </div>

          {/* Column 2: Platform */}
          <FooterColumn title="Platform" links={platformLinks} />

          {/* Column 3: Resources */}
          <FooterColumn title="Resources" links={resourceLinks} />

          {/* Column 4: Company */}
          <FooterColumn title="Company" links={companyLinks} />
        </div>
      </div>

      {/* Bottom bar */}
      <div className="border-t border-white/10">
        <div className="max-w-content mx-auto px-6 md:px-12 py-5 flex flex-col md:flex-row items-center justify-between gap-3">
          <p className="text-xs text-white/40">
            © {new Date().getFullYear()} OpenScouter. All rights reserved.
          </p>
          <p className="text-xs text-white/30">
            Made with care by neurodivergent minds and allies
          </p>
          <div className="flex items-center gap-4">
            <a
              href="https://linkedin.com"
              target="_blank"
              rel="noopener noreferrer"
              className="text-white/30 hover:text-white/60 transition-colors"
              aria-label="OpenScouter on LinkedIn"
            >
              <svg className="h-4 w-4" fill="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                <path d="M20.447 20.452h-3.554v-5.569c0-1.328-.027-3.037-1.852-3.037-1.853 0-2.136 1.445-2.136 2.939v5.667H9.351V9h3.414v1.561h.046c.477-.9 1.637-1.85 3.37-1.85 3.601 0 4.267 2.37 4.267 5.455v6.286zM5.337 7.433a2.062 2.062 0 01-2.063-2.065 2.064 2.064 0 112.063 2.065zm1.782 13.019H3.555V9h3.564v11.452zM22.225 0H1.771C.792 0 0 .774 0 1.729v20.542C0 23.227.792 24 1.771 24h20.451C23.2 24 24 23.227 24 22.271V1.729C24 .774 23.2 0 22.222 0h.003z" />
              </svg>
            </a>
            <a
              href="https://x.com"
              target="_blank"
              rel="noopener noreferrer"
              className="text-white/30 hover:text-white/60 transition-colors"
              aria-label="OpenScouter on X"
            >
              <svg className="h-4 w-4" fill="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
              </svg>
            </a>
          </div>
        </div>
      </div>
    </footer>
  );
}
