type Variant = "full" | "icon";
type Tone = "ink" | "cream";

const colors = {
  ink: {
    ring: "#2A1F18",
    c1: "#C85A3C",
    c2: "#8BA583",
    c3: "#F5E6C8",
    ringOnC3: "#2A1F18",
    word: "#2A1F18",
  },
  cream: {
    ring: "#FBF4E8",
    c1: "#E8A07A",
    c2: "#8BA583",
    c3: "#F5E6C8",
    ringOnC3: "transparent",
    word: "#FBF4E8",
  },
} as const;

export function KinLogo({
  variant = "full",
  tone = "ink",
  size = 32,
  className,
}: {
  variant?: Variant;
  tone?: Tone;
  size?: number;
  className?: string;
}) {
  const c = colors[tone];

  if (variant === "icon") {
    return (
      <svg
        width={size}
        height={size}
        viewBox="0 0 80 80"
        xmlns="http://www.w3.org/2000/svg"
        className={className}
        aria-label="Kin logo"
      >
        <g transform="translate(40, 40)">
          <circle cx="0" cy="0" r="36" fill="none" stroke={c.ring} strokeWidth="2.5" />
          <circle cx="-12" cy="-7" r="11" fill={c.c1} />
          <circle cx="9" cy="-9" r="9.5" fill={c.c2} />
          <circle cx="0" cy="8" r="8.5" fill={c.c3} stroke={c.ringOnC3} strokeWidth="1.5" />
        </g>
      </svg>
    );
  }

  const height = size;
  const width = Math.round((size * 280) / 130);
  return (
    <svg
      width={width}
      height={height}
      viewBox="0 0 280 130"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-label="Kin"
    >
      <g transform="translate(20, 30)">
        <circle cx="36" cy="36" r="34" fill="none" stroke={c.ring} strokeWidth="2" />
        <circle cx="25" cy="30" r="10.5" fill={c.c1} />
        <circle cx="44" cy="28" r="9" fill={c.c2} />
        <circle cx="36" cy="44" r="8" fill={c.c3} stroke={c.ringOnC3} strokeWidth="1.5" />
      </g>
      <text
        x="120"
        y="86"
        fontFamily="var(--font-fraunces), serif"
        fontSize="72"
        fontWeight="500"
        fill={c.word}
        letterSpacing="-3"
      >
        Kin
      </text>
    </svg>
  );
}
