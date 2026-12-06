import { cn } from "@/lib/utils";

/**
 * The Exinovia molecule mark, rebuilt as vector geometry from the letterhead artwork:
 * seven atoms on a regular hexagon, with the right-hand bond left open to form an "E".
 */
const ATOMS: [number, number][] = [
  [0, -100],
  [-86.6, -50],
  [86.6, -50],
  [-86.6, 50],
  [86.6, 50],
  [0, 100],
];
const CENTRE: [number, number] = [0, 0];
const BONDS: [[number, number], [number, number]][] = [
  [ATOMS[0]!, ATOMS[1]!],
  [ATOMS[0]!, ATOMS[2]!],
  [ATOMS[1]!, ATOMS[3]!],
  [ATOMS[1]!, CENTRE],
  [CENTRE, ATOMS[3]!],
  [ATOMS[3]!, ATOMS[5]!],
  [ATOMS[5]!, ATOMS[4]!],
];
const ATOM_RADIUS = 31;
const BOND_WIDTH = 22;

export function LogoMark({
  id,
  tone = "color",
  className,
  title,
}: {
  /** Unique per page: used for the gradient id. */
  id: string;
  /** `color` for light backgrounds, `inverse` for dark/brand backgrounds. */
  tone?: "color" | "inverse";
  className?: string;
  title?: string;
}) {
  const gradientId = `${id}-mark-gradient`;
  const paint = tone === "color" ? `url(#${gradientId})` : "currentColor";

  return (
    <svg
      viewBox="-118 -131 236 262"
      className={cn(tone === "inverse" && "text-white", className)}
      role={title ? "img" : undefined}
      aria-hidden={title ? undefined : true}
    >
      {title && <title>{title}</title>}
      {tone === "color" && (
        <defs>
          <radialGradient id={gradientId} cx="0" cy="0" r="120" gradientUnits="userSpaceOnUse">
            <stop offset="0" style={{ stopColor: "var(--color-accent)" }} />
            <stop offset="1" style={{ stopColor: "var(--color-primary)" }} />
          </radialGradient>
        </defs>
      )}
      <g stroke={paint} strokeWidth={BOND_WIDTH}>
        {BONDS.map(([[x1, y1], [x2, y2]]) => (
          <line key={`${x1},${y1}-${x2},${y2}`} x1={x1} y1={y1} x2={x2} y2={y2} />
        ))}
      </g>
      <g fill={paint}>
        {ATOMS.map(([cx, cy]) => (
          <circle key={`${cx},${cy}`} cx={cx} cy={cy} r={ATOM_RADIUS} />
        ))}
      </g>
      <circle
        cx={CENTRE[0]}
        cy={CENTRE[1]}
        r={ATOM_RADIUS}
        fill={tone === "color" ? paint : "var(--color-accent)"}
      />
    </svg>
  );
}
