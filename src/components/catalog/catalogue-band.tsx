import Image from "next/image";
import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

// From `xl` everything follows the page margins of Container size="wide".
export const LIST_MARGIN = "px-4 sm:px-8 lg:px-10 xl:px-[max(72px,min(5vw,96px),(100vw-1728px)/2)]";
/** The card floating over the catalogue band's edge sits 24 px further in than the list. */
export const CARD_MARGIN =
  "mx-6 sm:mx-10 lg:mx-14 xl:mx-[calc(max(72px,min(5vw,96px),(100vw-1728px)/2)+24px)]";

/** Side margins, padding and corners of each kind of band. */
const SHAPES = {
  // The band is inset by 32 px, so its padding is the page margin less 24 px.
  default:
    "mx-4 rounded-b-[22px] px-[18px] pt-3.5 sm:mx-8 sm:px-8 lg:rounded-b-[28px] lg:px-4 lg:pt-5 xl:px-[calc(max(72px,min(5vw,96px),(100vw-1728px)/2)-24px)]",
  // The catalogue: 274 px tall from `md`, its text 24 px further in than the list beneath.
  catalogue:
    "mx-4 rounded-b-[22px] px-[18px] pt-3.5 sm:mx-8 sm:px-8 md:min-h-[274px] md:rounded-b-[28px] md:pt-[26px] md:pb-8 lg:pr-12 lg:pl-16 xl:pl-[calc(max(72px,min(5vw,96px),(100vw-1728px)/2)-8px)]",
  // Ingredient pages: full width on phones, with larger corners from `md`.
  ingredient:
    "rounded-b-[28px] px-5 pt-4 md:mx-8 md:rounded-b-[40px] md:px-8 md:pt-[26px] lg:px-12 xl:px-[calc(max(72px,min(5vw,96px),(100vw-1728px)/2)-24px)]",
};

/**
 * Compact navy band that opens the catalogue and ingredient pages, joined to the header. A white
 * card floats over its lower edge: leave room for it with bottom padding in `className`, which also
 * sets the stacking order.
 */
export function CatalogueBand({
  labelledBy,
  className,
  photo = false,
  gradient = false,
  shape = "default",
  children,
}: {
  labelledBy: string;
  className?: string;
  /** The catalogue photo: on the right from md, fading into the navy towards the text; behind a navy veil on phones. */
  photo?: boolean;
  /** Navy into cyan, as on the ingredient pages (white text keeps 4.5:1 up to 75%). */
  gradient?: boolean;
  shape?: keyof typeof SHAPES;
  children: ReactNode;
}) {
  return (
    <section
      aria-labelledby={labelledBy}
      className={cn(
        "on-navy relative text-white",
        SHAPES[shape],
        gradient
          ? "bg-[linear-gradient(90deg,#204b8a_0%,#1c5f98_50%,#21a8c1_100%)] md:bg-[linear-gradient(118deg,#1f4a8a_0%,#1c5f98_45%,#1c80a0_75%,#22a9c2_100%)]"
          : "bg-navy-band",
        className,
      )}
    >
      <div aria-hidden="true" className="absolute inset-0 overflow-hidden rounded-[inherit]">
        {photo && (
          <div className="absolute inset-0">
            <Image
              src="/images/catalogue/band.webp"
              alt=""
              fill
              preload
              sizes="100vw"
              className="object-cover object-[82%_center] md:object-right"
            />
            <div className="absolute inset-0 bg-[linear-gradient(180deg,rgb(21_51_90/0.55)_0%,rgb(21_51_90/0.88)_45%,rgb(21_51_90/0.96)_100%)] md:bg-[linear-gradient(90deg,rgb(21_51_90/0.97)_0%,rgb(21_51_90/0.92)_38%,rgb(21_51_90/0.55)_62%,rgb(21_51_90/0.12)_84%,rgb(21_51_90/0.05)_100%)]" />
          </div>
        )}
      </div>
      <div className="relative">{children}</div>
    </section>
  );
}
