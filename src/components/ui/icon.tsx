import {
  Atom,
  Blend,
  ClipboardCheck,
  Factory,
  FileText,
  Gem,
  Microscope,
  MountainSnow,
  Rocket,
  TrendingUp,
  Droplet,
  Droplets,
  Flame,
  FlaskConical,
  Layers,
  Leaf,
  type LucideIcon,
  type LucideProps,
  MessageCircle,
  Mountain,
  Nut,
  Package,
  Pill,
  Pipette,
  Scale,
  Search,
  ShieldCheck,
  Sparkles,
  Sun,
  TestTube,
  Waves,
  Wind,
} from "lucide-react";
import { brandIconPaths } from "./brand-icons";

/**
 * Icons that content and catalog files can reference by name (e.g. `"icon": "leaf"`): the Exinovia
 * brand icons (`brand-icons.ts`) plus these general-purpose Lucide icons. Add an entry to either to
 * make a new icon available to content editors.
 */
const registry: Record<string, LucideIcon> = {
  atom: Atom,
  blend: Blend,
  "clipboard-check": ClipboardCheck,
  factory: Factory,
  "file-text": FileText,
  gem: Gem,
  microscope: Microscope,
  "mountain-snow": MountainSnow,
  rocket: Rocket,
  "trending-up": TrendingUp,
  droplet: Droplet,
  droplets: Droplets,
  flame: Flame,
  "flask-conical": FlaskConical,
  layers: Layers,
  leaf: Leaf,
  "message-circle": MessageCircle,
  mountain: Mountain,
  nut: Nut,
  package: Package,
  pill: Pill,
  pipette: Pipette,
  scale: Scale,
  search: Search,
  "shield-check": ShieldCheck,
  sparkles: Sparkles,
  sun: Sun,
  "test-tube": TestTube,
  waves: Waves,
  wind: Wind,
};

/** Every icon name content can use, brand icons first (the catalogue editor offers these). */
export const iconNames: string[] = [...Object.keys(brandIconPaths), ...Object.keys(registry)];

export function hasIcon(name: string): boolean {
  return name in brandIconPaths || name in registry;
}

export function Icon({ name, ...props }: { name: string } & LucideProps) {
  const path = brandIconPaths[name];
  if (path) {
    // Same drawing conventions as Lucide, at the site design's 1.6 px stroke.
    const { size = 24, ...rest } = props;
    return (
      <svg
        xmlns="http://www.w3.org/2000/svg"
        width={size}
        height={size}
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth={1.6}
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
        {...rest}
      >
        <path d={path} />
      </svg>
    );
  }
  const Component = registry[name] ?? FlaskConical;
  return <Component aria-hidden="true" {...props} />;
}
