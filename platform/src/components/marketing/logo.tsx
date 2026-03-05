/** OpenScouter binoculars+smile logo — matches the brand asset */
export function OpenScouterIcon({ className = "h-8 w-8", color = "#1A9E8F" }: { className?: string; color?: string }) {
  return (
    <svg
      viewBox="0 0 64 64"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      {/* Left lens */}
      <circle cx="20" cy="24" r="12" stroke={color} strokeWidth="4" fill="none" />
      {/* Right lens */}
      <circle cx="44" cy="24" r="12" stroke={color} strokeWidth="4" fill="none" />
      {/* Bridge between lenses */}
      <path d="M32 20c-1.5-3-4-4-4-4" stroke={color} strokeWidth="3" strokeLinecap="round" fill="none" />
      <path d="M32 20c1.5-3 4-4 4-4" stroke={color} strokeWidth="3" strokeLinecap="round" fill="none" />
      {/* Left eyebrow / top curve */}
      <path d="M8 18c0-6 5-10 12-10" stroke={color} strokeWidth="3" strokeLinecap="round" fill="none" />
      {/* Right eyebrow / top curve */}
      <path d="M56 18c0-6-5-10-12-10" stroke={color} strokeWidth="3" strokeLinecap="round" fill="none" />
      {/* Smile */}
      <path d="M18 46c4 6 24 6 28 0" stroke={color} strokeWidth="3.5" strokeLinecap="round" fill="none" />
    </svg>
  );
}

/** Full logo: icon + wordmark */
export function OpenScouterLogo({ className = "", iconSize = "h-8 w-8" }: { className?: string; iconSize?: string }) {
  return (
    <div className={`flex items-center gap-2.5 ${className}`}>
      <OpenScouterIcon className={iconSize} />
      <span className="font-heading font-semibold tracking-wide text-white text-sm">
        Open<span className="font-bold">Scouter</span>
      </span>
    </div>
  );
}

/** Compact icon-only version for favicon-sized uses */
export function OpenScouterMark({ className = "h-6 w-6" }: { className?: string }) {
  return <OpenScouterIcon className={className} />;
}
