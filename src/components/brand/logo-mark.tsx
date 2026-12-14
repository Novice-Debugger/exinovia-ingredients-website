import { cn } from "@/lib/utils";

/**
 * The Exinovia "E" network mark, from the founder's official vector files
 * (public/brand/logo-mark.svg): seven atoms joined by bonds, with the right-hand side open.
 */
const ATOMS: [number, number][] = [
  [204.714, 57.569],
  [53.857, 145.508],
  [355.538, 145.762],
  [205.246, 229.996],
  [54.213, 324.887],
  [354.648, 325.445],
  [204.77, 403.411],
];
const ATOM_RADIUS = 53.875;
const BONDS = [
  "189.614,33.294 41.404,125.489 61.291,157.459 209.500,65.264",
  "198.328,67.912 346.952,159.668 366.731,127.632 218.107,35.875",
  "33.240,145.505 33.219,324.884 70.869,324.889 70.890,145.510",
  "45.645,158.842 193.130,249.669 212.873,217.611 65.388,126.783",
  "196.774,216.171 44.701,309.364 64.373,341.466 216.446,248.273",
  "42.826,343.177 186.560,432.661 206.459,400.699 62.725,311.215",
  "221.167,429.849 364.331,341.057 344.486,309.061 201.323,397.854",
];
/** Official radial gradient, centre to edge. */
const GRADIENT: [number, string][] = [
  [0, "#03B7CA"],
  [0.18, "#07A7C0"],
  [0.44, "#117FA9"],
  [0.71, "#196197"],
  [0.89, "#1F4B8A"],
  [1, "#214687"],
];

export function LogoMark({
  id,
  tone = "color",
  className,
  title,
}: {
  /** Unique per page: used for the gradient id. */
  id: string;
  /** `color` for light backgrounds, `inverse` (white) for dark/brand backgrounds. */
  tone?: "color" | "inverse";
  className?: string;
  title?: string;
}) {
  const gradientId = `${id}-mark-gradient`;

  return (
    <svg
      viewBox="-0.02 3.69 409.43 453.59"
      className={cn(tone === "inverse" && "text-white", className)}
      role={title ? "img" : undefined}
      aria-hidden={title ? undefined : true}
    >
      {title && <title>{title}</title>}
      {tone === "color" && (
        <defs>
          <radialGradient
            id={gradientId}
            gradientUnits="userSpaceOnUse"
            cx={ATOMS[3]![0]}
            cy={ATOMS[3]![1]}
            r="225"
          >
            {GRADIENT.map(([offset, color]) => (
              <stop key={offset} offset={offset} stopColor={color} />
            ))}
          </radialGradient>
        </defs>
      )}
      <g fill={tone === "color" ? `url(#${gradientId})` : "currentColor"}>
        {ATOMS.map(([cx, cy]) => (
          <circle key={`${cx},${cy}`} cx={cx} cy={cy} r={ATOM_RADIUS} />
        ))}
        {BONDS.map((points) => (
          <polygon key={points} points={points} />
        ))}
      </g>
    </svg>
  );
}
