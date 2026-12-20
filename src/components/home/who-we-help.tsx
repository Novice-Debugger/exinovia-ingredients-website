"use client";

import { audiences } from "@content/audiences";
import { homeContent } from "@content/pages/home";
import Link from "next/link";
import { useRef, useState } from "react";
import { Icon } from "@/components/ui/icon";
import { Topo } from "@/components/ui/topo";
import { cn } from "@/lib/utils";

const copy = homeContent.hero.whoWeHelp;

/**
 * Phones only: the four kinds of customer, one card at a time. The chips and dots choose a card;
 * a sideways swipe on the card moves to the next or previous one.
 */
export function WhoWeHelp() {
  const [index, setIndex] = useState(0);
  const startX = useRef<number | null>(null);
  const audience = audiences[index] ?? audiences[0];
  const go = (next: number) => setIndex((next + audiences.length) % audiences.length);

  return (
    <section
      aria-labelledby="who-we-help"
      className="relative mt-6 overflow-hidden rounded-t-[28px] bg-navy-panel px-5 pt-5 pb-7 text-white md:hidden"
    >
      <Topo name="hero-panel-mobile" className="opacity-10" />
      <div
        aria-hidden="true"
        className="absolute -top-[140px] -right-[140px] size-[360px] rounded-full bg-cyan-glow opacity-90"
      />
      <div className="relative">
        <p className="flex items-center gap-2.5 text-xs font-bold tracking-[0.16em] text-cyan-light uppercase">
          <span aria-hidden="true" className="h-0.5 w-6 bg-cyan-light" />
          {copy.eyebrow}
        </p>
        <h2
          id="who-we-help"
          className="mt-2.5 font-display text-[22px] leading-[1.25] font-bold text-white"
        >
          {copy.title}{" "}
          <span className="font-accent font-normal text-cyan-light italic">{copy.accent}</span>{" "}
          {copy.rest}
        </h2>

        <div
          role="tablist"
          aria-label="Kinds of customer"
          className="-mx-5 mt-4 flex [scrollbar-width:none] gap-2 overflow-x-auto px-5"
        >
          {audiences.map((item, i) => (
            <button
              key={item.id}
              type="button"
              role="tab"
              id={`who-tab-${item.id}`}
              aria-selected={i === index}
              aria-controls="who-card"
              onClick={() => setIndex(i)}
              className={cn(
                "shrink-0 rounded-full border px-[13px] py-2 text-[13px] font-bold transition-colors focus-visible:outline-white",
                i === index
                  ? "border-white bg-white text-primary"
                  : "border-white/20 bg-white/10 text-white",
              )}
            >
              {item.short}
            </button>
          ))}
        </div>

        <div
          id="who-card"
          role="tabpanel"
          aria-labelledby={`who-tab-${audience.id}`}
          onTouchStart={(e) => (startX.current = e.touches[0]?.clientX ?? null)}
          onTouchEnd={(e) => {
            const end = e.changedTouches[0]?.clientX;
            if (startX.current === null || end === undefined) return;
            const moved = end - startX.current;
            if (Math.abs(moved) > 40) go(index + (moved < 0 ? 1 : -1));
            startX.current = null;
          }}
          className="mt-4 rounded-[18px] bg-canvas p-[18px] text-ink shadow-[0_30px_60px_-28px_rgb(5_18_40/0.6)]"
        >
          <div className="flex items-center gap-3">
            <span className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-ice text-teal">
              <Icon name={audience.icon} strokeWidth={1.6} className="size-[22px]" />
            </span>
            <div>
              <h3 className="font-display text-lg leading-tight font-bold text-primary">
                {audience.name}
              </h3>
              <p className="text-[13px] font-medium text-ink-subtle">{audience.focus}</p>
            </div>
          </div>
          <div className="mt-3.5 rounded-xl bg-surface px-3.5 py-3">
            <p className="text-[10.5px] font-bold tracking-[0.12em] text-ink-subtle uppercase">
              Your focus
            </p>
            <p className="mt-[3px] text-sm leading-[1.45] font-semibold text-ink-soft">
              {audience.homeFocus}
            </p>
          </div>
          <div className="mt-2 rounded-xl border border-[#cfeaf1] bg-[#f2fafc] px-3.5 py-3">
            <p className="text-[10.5px] font-bold tracking-[0.12em] text-[#11707f] uppercase">
              How we help
            </p>
            <p className="mt-[3px] text-sm leading-[1.45] font-medium text-ink-soft">
              {audience.help}
            </p>
          </div>
          <div className="mt-3.5 grid grid-cols-2 gap-2">
            {audience.homeLinks.map((link, i) => (
              <Link
                key={link.label}
                href={link.href}
                className={cn(
                  "flex h-[46px] items-center justify-center rounded-xl text-sm font-bold",
                  i === 0 ? "bg-primary text-white" : "border border-divider text-primary",
                )}
              >
                {link.label}
              </Link>
            ))}
          </div>
        </div>

        <div className="mt-4 flex justify-center gap-1.5">
          {audiences.map((item, i) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setIndex(i)}
              aria-label={`Show ${item.name}`}
              aria-current={i === index ? "true" : undefined}
              className="flex h-6 items-center focus-visible:outline-white"
            >
              <span
                className={cn(
                  "block h-[7px] rounded-full transition-all",
                  i === index ? "w-[22px] bg-white" : "w-[7px] bg-white/35",
                )}
              />
            </button>
          ))}
        </div>
      </div>
    </section>
  );
}
