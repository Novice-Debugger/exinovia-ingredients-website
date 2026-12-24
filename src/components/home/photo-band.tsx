import Image from "next/image";
import type { ReactNode } from "react";
import type { BandImage } from "@/lib/content/types";
import { cn } from "@/lib/utils";

/**
 * Home sections 2–5 (December 2026 revision): a wide rounded photo with a white card lifted over
 * its lower edge. Side margins are 20 / 32 / 40 px, then 120 px at 1440 px, with the content at most
 * 1200 px wide on larger screens.
 */
export function PhotoBand({
  labelledBy,
  image,
  tone = "white",
  short = false,
  footerFlush = false,
  className,
  cardClassName,
  cardPaddingX = "lg:px-12 xl:px-14",
  children,
}: {
  labelledBy: string;
  image: BandImage;
  /** Section background: white or the pale surface. */
  tone?: "white" | "surface";
  /** The closing call to action uses a lower photo. */
  short?: boolean;
  /** The page's last section: the footer follows without its usual top margin. */
  footerFlush?: boolean;
  /** Vertical padding of the section. */
  className?: string;
  cardClassName?: string;
  /** Side padding of the card from `lg` (cn() does not merge conflicting classes). */
  cardPaddingX?: string;
  children: ReactNode;
}) {
  return (
    <section
      aria-labelledby={labelledBy}
      data-footer-flush={footerFlush || undefined}
      className={cn(
        "px-5 sm:px-8 lg:px-10 xl:px-[max(72px,(100vw-1200px)/2)]",
        tone === "surface" ? "bg-[#f4f7fa]" : "bg-canvas",
        className,
      )}
    >
      <div
        className={cn(
          "overflow-clip rounded-[20px] bg-[#eef3f8] md:rounded-[24px] lg:rounded-[28px]",
          short ? "h-[200px] md:h-[280px] lg:h-[360px]" : "h-[220px] md:h-[300px] lg:h-[420px]",
        )}
      >
        <Image
          src={image.src}
          alt={image.alt}
          width={image.width}
          height={image.height}
          sizes="(min-width: 1440px) 1200px, 100vw"
          style={image.position ? { objectPosition: image.position } : undefined}
          className="size-full motion-photo object-cover"
        />
      </div>
      <div
        className={cn(
          "motion-rise relative mx-2.5 -mt-[60px] rounded-[20px] bg-canvas px-[22px] pt-7 pb-[26px] shadow-[0_18px_44px_rgb(20_45_85/0.12)] md:mx-8 md:-mt-[110px] md:rounded-[24px] md:px-10 md:pt-10 md:pb-9 lg:mx-10 lg:-mt-[150px] lg:rounded-[28px] lg:py-12 lg:shadow-[0_24px_60px_rgb(20_45_85/0.12)] xl:mx-20",
          cardPaddingX,
          cardClassName,
        )}
      >
        {children}
      </div>
    </section>
  );
}

/**
 * Section heading in the revision's sizes: the accent (Fraunces italic) starts a new line on phones
 * and tablets and, unless `breakOnDesktop`, follows on the same line from `lg`.
 */
export function BandTitle({
  id,
  title,
  accent,
  breakOnDesktop = false,
  className,
  size = "text-[26px] leading-[1.15] md:text-[32px] lg:text-[36px] lg:leading-[1.12]",
}: {
  id: string;
  title: ReactNode;
  accent: string;
  breakOnDesktop?: boolean;
  className?: string;
  size?: string;
}) {
  return (
    <h2
      id={id}
      className={cn(
        "font-display font-bold tracking-[-0.015em] text-wrap text-primary",
        size,
        className,
      )}
    >
      {title} <br className={breakOnDesktop ? undefined : "lg:hidden"} />
      <BandAccent>{accent}</BandAccent>
    </h2>
  );
}

export function BandAccent({ children }: { children: ReactNode }) {
  return (
    <span className="font-accent font-normal tracking-normal text-teal italic">{children}</span>
  );
}
