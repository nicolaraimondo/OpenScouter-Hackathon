import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./src/pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        // OpenScouter Design System — token-based
        background: "hsl(var(--background))",
        foreground: "hsl(var(--foreground))",
        card: {
          DEFAULT: "hsl(var(--card))",
          foreground: "hsl(var(--card-foreground))",
        },
        popover: {
          DEFAULT: "hsl(var(--popover))",
          foreground: "hsl(var(--popover-foreground))",
        },
        primary: {
          DEFAULT: "hsl(var(--primary))",
          foreground: "hsl(var(--primary-foreground))",
        },
        secondary: {
          DEFAULT: "hsl(var(--secondary))",
          foreground: "hsl(var(--secondary-foreground))",
        },
        muted: {
          DEFAULT: "hsl(var(--muted))",
          foreground: "hsl(var(--muted-foreground))",
        },
        accent: {
          DEFAULT: "hsl(var(--accent))",
          foreground: "hsl(var(--accent-foreground))",
        },
        destructive: {
          DEFAULT: "hsl(var(--destructive))",
          foreground: "hsl(var(--destructive-foreground))",
        },
        success: {
          DEFAULT: "hsl(var(--success))",
          foreground: "hsl(var(--success-foreground))",
        },
        warning: {
          DEFAULT: "hsl(var(--warning))",
          foreground: "hsl(var(--warning-foreground))",
        },
        border: "hsl(var(--border))",
        input: "hsl(var(--input))",
        ring: "hsl(var(--ring))",
        sidebar: {
          DEFAULT: "hsl(var(--sidebar))",
          foreground: "hsl(var(--sidebar-foreground))",
          border: "hsl(var(--sidebar-border))",
          accent: "hsl(var(--sidebar-accent))",
        },
        // Named brand colors for direct use
        "deep-navy": "#0B1D3A",
        teal: "#00D4AA",
        "teal-light": "#E0FAF3",
        "warm-slate": "#3D4F5F",
        "soft-cream": "#FFF8F0",
        lavender: "#9B8EC4",
        "lavender-light": "#F0EDF8",
        coral: "#FF6B6B",
        "muted-gold": "#C4A35A",
        // Additional neutrals for marketing pages
        "off-white": "#F7F8FA",
        "light-grey": "#E8ECF0",
        "medium-grey": "#566574",
      },
      borderRadius: {
        lg: "var(--radius)",
        md: "calc(var(--radius) - 2px)",
        sm: "calc(var(--radius) - 4px)",
      },
      fontFamily: {
        heading: ["var(--font-outfit)", "Outfit", "system-ui", "sans-serif"],
        sans: ["var(--font-atkinson)", "Atkinson Hyperlegible", "Verdana", "sans-serif"],
        mono: ["var(--font-jetbrains-mono)", "JetBrains Mono", "Consolas", "monospace"],
      },
      fontSize: {
        // Marketing typography (ND-friendly — Outfit headings, Atkinson body)
        "hero": ["3.5rem", { lineHeight: "1.15", fontWeight: "700", letterSpacing: "-0.01em" }],
        "h1": ["2.5rem", { lineHeight: "1.2", fontWeight: "700" }],
        "h2": ["2rem", { lineHeight: "1.3", fontWeight: "700" }],
        "h3": ["1.5rem", { lineHeight: "1.4", fontWeight: "600" }],
        "body-lg": ["1.25rem", { lineHeight: "1.7", fontWeight: "400", letterSpacing: "0.02em" }],
        "body": ["1.125rem", { lineHeight: "1.7", fontWeight: "400", letterSpacing: "0.02em" }],
        "body-sm": ["1rem", { lineHeight: "1.6", fontWeight: "400" }],
        // B2B typography scale (dashboard)
        "b2b-h1": ["2rem", { lineHeight: "1.3", fontWeight: "700" }],
        "b2b-h2": ["1.5rem", { lineHeight: "1.35", fontWeight: "600" }],
        "b2b-h3": ["1.25rem", { lineHeight: "1.4", fontWeight: "600" }],
        "b2b-body": ["1rem", { lineHeight: "1.6", fontWeight: "400" }],
        "b2b-small": ["0.875rem", { lineHeight: "1.5", fontWeight: "400" }],
        "b2b-caption": ["0.75rem", { lineHeight: "1.4", fontWeight: "500" }],
        // Tester typography scale (larger for ND readers)
        "tester-h1": ["1.75rem", { lineHeight: "1.35", fontWeight: "700" }],
        "tester-h2": ["1.375rem", { lineHeight: "1.4", fontWeight: "600" }],
        "tester-h3": ["1.125rem", { lineHeight: "1.45", fontWeight: "600" }],
        "tester-body": ["1.125rem", { lineHeight: "1.7", fontWeight: "400", letterSpacing: "0.02em" }],
        "tester-small": ["1rem", { lineHeight: "1.6", fontWeight: "400" }],
      },
      spacing: {
        section: "5rem",       // 80px section padding
        "card-gap": "1.5rem",  // 24px card gap
        paragraph: "1.5rem",   // 24px paragraph margin
      },
      boxShadow: {
        card: "var(--shadow-card)",
      },
      keyframes: {
        "fade-in": {
          from: { opacity: "0", transform: "translateY(4px)" },
          to: { opacity: "1", transform: "translateY(0)" },
        },
        "fade-in-up": {
          from: { opacity: "0", transform: "translateY(16px)" },
          to: { opacity: "1", transform: "translateY(0)" },
        },
        "slide-in-right": {
          from: { transform: "translateX(100%)" },
          to: { transform: "translateX(0)" },
        },
        "slide-down": {
          from: { opacity: "0", transform: "translateY(-8px)" },
          to: { opacity: "1", transform: "translateY(0)" },
        },
        "pulse-ring": {
          "0%": { transform: "scale(1)", opacity: "1" },
          "100%": { transform: "scale(1.5)", opacity: "0" },
        },
        "gradient-drift": {
          "0%, 100%": { transform: "translate(0, 0) scale(1)" },
          "33%": { transform: "translate(30px, -20px) scale(1.1)" },
          "66%": { transform: "translate(-20px, 15px) scale(0.95)" },
        },
        "ticker-slide-up": {
          "0%": { transform: "translateY(0)" },
          "100%": { transform: "translateY(-50%)" },
        },
      },
      animation: {
        "fade-in": "fade-in var(--animation-duration, 200ms) ease-out",
        "fade-in-up": "fade-in-up 600ms ease-out",
        "slide-in-right": "slide-in-right 300ms ease-out",
        "slide-down": "slide-down 200ms ease-out",
        "pulse-ring": "pulse-ring 1.5s cubic-bezier(0.4, 0, 0.6, 1) infinite",
        "gradient-drift": "gradient-drift 20s ease-in-out infinite",
        "ticker-slide-up": "ticker-slide-up 700ms cubic-bezier(0.4, 0, 0.2, 1) forwards",
      },
      maxWidth: {
        content: "1200px",
        prose: "720px", // ND-friendly narrow reading column
      },
    },
  },
  plugins: [require("tailwindcss-animate")],
};
export default config;
