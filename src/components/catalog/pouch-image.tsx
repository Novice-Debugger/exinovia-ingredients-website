import Image from "next/image";
import { cn } from "@/lib/utils";

/** The blank Exinovia pouch photo; the ingredient name is printed on its label. */
const POUCH = { src: "/images/catalogue/pouch.jpg", width: 1224, height: 920 };

/**
 * Splits "Activated Charcoal Powder – Coconut Shell" into the name and the line under it, and picks
 * a type size that fits the label (sizes in % of the photo's width, as in the design).
 */
function labelText(name: string) {
  const [main = name, ...rest] = name.split(" – ");
  const size = main.length <= 10 ? 3.9 : main.length <= 16 ? 3.3 : 2.8;
  return { main, sub: rest.join(" – "), size };
}

/**
 * An ingredient's photo: the Exinovia pouch with the name on its label. Fills its parent, which sets
 * the size; the photo covers it like object-fit: cover, centred, and the label is drawn on the photo
 * itself, so it stays on the pouch whatever the box's shape.
 */
export function PouchImage({
  name,
  sizes,
  eager = false,
  className,
}: {
  name: string;
  sizes: string;
  eager?: boolean;
  className?: string;
}) {
  const { main, sub, size } = labelText(name);
  return (
    <div className={cn("[container-type:size] relative overflow-hidden bg-[#d9e3ef]", className)}>
      {/* The photo at its own shape, as wide as needed to cover the box. */}
      <div
        style={{ width: `max(100cqw, ${(100 * POUCH.width) / POUCH.height}cqh)` }}
        className="[container-type:inline-size] absolute top-1/2 left-1/2 aspect-[1224/920] -translate-1/2"
      >
        <Image
          src={POUCH.src}
          alt=""
          fill
          sizes={sizes}
          loading={eager ? "eager" : undefined}
          className="object-cover"
        />
        <div
          aria-hidden="true"
          className="absolute top-[56.5%] left-[34.5%] flex h-[22%] w-[31%] flex-col items-center justify-center text-center text-[#1d4a8c] mix-blend-multiply"
        >
          <span
            style={{ fontSize: `${size}cqw` }}
            className="line-clamp-3 font-display leading-[1.08] font-extrabold tracking-[-0.01em] [overflow-wrap:anywhere]"
          >
            {main}
          </span>
          {sub && (
            <span className="mt-[0.5cqw] line-clamp-1 font-display text-[2.3cqw] leading-[1.15] font-semibold">
              {sub}
            </span>
          )}
        </div>
      </div>
    </div>
  );
}
