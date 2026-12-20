import Image from "next/image";
import type { ReactNode } from "react";
import { Topo } from "@/components/ui/topo";
import { cn } from "@/lib/utils";

// From `xl` everything follows the page margins of Container size="wide".
export const LIST_MARGIN = "px-4 sm:px-8 lg:px-10 xl:px-[max(72px,min(5vw,96px),(100vw-1728px)/2)]";
/** The card floating over the catalogue band's edge sits 24 px further in than the list. */
export const CARD_MARGIN =
  "mx-6 sm:mx-10 lg:mx-14 xl:mx-[calc(max(72px,min(5vw,96px),(100vw-1728px)/2)+24px)]";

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
  children,
}: {
  labelledBy: string;
  className?: string;
  /** From md: the catalogue photo on the right, fading into the navy towards the text. */
  photo?: boolean;
  /** From md: navy into cyan, as on the ingredient pages (white text keeps 4.5:1 up to 75%). */
  gradient?: boolean;
  children: ReactNode;
}) {
  return (
    <section
      aria-labelledby={labelledBy}
      className={cn(
        // The band is inset by 32 px, so its padding is the page margin less 24 px.
        "on-navy relative mx-4 rounded-b-[22px] bg-navy-band px-[18px] pt-3.5 text-white sm:mx-8 sm:px-8 lg:rounded-b-[28px] lg:px-4 lg:pt-5 xl:px-[calc(max(72px,min(5vw,96px),(100vw-1728px)/2)-24px)]",
        gradient &&
          "md:bg-[linear-gradient(118deg,#1f4a8a_0%,#1c5f98_45%,#1c80a0_75%,#22a9c2_100%)]",
        className,
      )}
    >
      <div aria-hidden="true" className="absolute inset-0 overflow-hidden rounded-[inherit]">
        <Topo
          name="catalogue-band"
          mobile="catalogue-band-mobile"
          className={gradient ? "md:hidden" : undefined}
        />
        {photo && (
          <div className="absolute inset-0 max-md:hidden">
            <Image
              src="/images/catalogue/band.webp"
              alt=""
              fill
              preload
              sizes="(min-width: 48rem) 100vw, 1px"
              className="object-cover object-right"
            />
            <div className="absolute inset-0 bg-[linear-gradient(90deg,rgb(21_51_90/0.97)_0%,rgb(21_51_90/0.92)_38%,rgb(21_51_90/0.55)_62%,rgb(21_51_90/0.12)_84%,rgb(21_51_90/0.05)_100%)]" />
          </div>
        )}
      </div>
      <div className="relative">{children}</div>
    </section>
  );
}
