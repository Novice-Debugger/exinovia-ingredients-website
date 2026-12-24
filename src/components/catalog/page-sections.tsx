"use client";

import { type KeyboardEvent, type ReactNode, useEffect, useRef, useState } from "react";
import { Container } from "@/components/ui/container";
import { cn } from "@/lib/utils";

interface PageSection {
  id: string;
  tab: string;
  title: string;
  content: ReactNode;
}

/**
 * The text sections of an ingredient page as tabs, one section at a time. Every section is in the
 * HTML; `#<id>` opens one.
 */
export function PageSections({ sections, aside }: { sections: PageSection[]; aside: ReactNode }) {
  const first = sections[0]?.id ?? "";
  const [active, setActive] = useState(first);
  const tabRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const ids = sections.map((section) => section.id).join(" ");

  // A link to #specifications (from this page or elsewhere) opens that section.
  useEffect(() => {
    const known = ids.split(" ");
    const sync = () => {
      const id = decodeURIComponent(window.location.hash.slice(1));
      if (!known.includes(id)) return;
      setActive(id);
    };
    sync();
    window.addEventListener("hashchange", sync);
    return () => window.removeEventListener("hashchange", sync);
  }, [ids]);

  const select = (index: number) => {
    const section = sections[index];
    if (!section) return;
    setActive(section.id);
    tabRefs.current[index]?.focus();
  };

  // WAI-ARIA tabs: arrow keys, Home and End move between tabs.
  const onKeyDown = (event: KeyboardEvent<HTMLButtonElement>, index: number) => {
    const last = sections.length - 1;
    const to =
      event.key === "ArrowRight"
        ? index === last
          ? 0
          : index + 1
        : event.key === "ArrowLeft"
          ? index === 0
            ? last
            : index - 1
          : event.key === "Home"
            ? 0
            : event.key === "End"
              ? last
              : -1;
    if (to < 0) return;
    event.preventDefault();
    select(to);
  };

  return (
    <Container size="wide" className="motion-rise">
      <div
        role="tablist"
        aria-label="About this ingredient"
        className="mt-3.5 flex gap-6 border-b border-line md:mt-[30px] md:gap-[30px]"
      >
        {sections.map(({ id, tab }, index) => {
          const selected = id === active;
          return (
            <button
              key={id}
              ref={(node) => {
                tabRefs.current[index] = node;
              }}
              type="button"
              role="tab"
              id={`${id}-tab`}
              aria-selected={selected}
              aria-controls={`${id}-panel`}
              tabIndex={selected ? 0 : -1}
              onClick={() => setActive(id)}
              onKeyDown={(event) => onKeyDown(event, index)}
              className={cn(
                "-mb-px cursor-pointer border-b-2 pt-3.5 pb-3 text-[15px] transition-colors hover:text-teal-text md:pt-0 md:pb-3.5",
                selected
                  ? "border-accent font-bold text-primary"
                  : "border-transparent font-medium text-ink-soft",
              )}
            >
              {tab}
            </button>
          );
        })}
      </div>
      <div className="lg:grid lg:grid-cols-[minmax(0,1fr)_300px] lg:gap-8 xl:grid-cols-[minmax(0,1fr)_400px] xl:gap-14">
        <div className="pt-[22px] md:pt-9">
          {sections.map(({ id, title, content }) => (
            <section
              key={id}
              id={`${id}-panel`}
              role="tabpanel"
              aria-labelledby={id}
              hidden={id !== active}
            >
              <h2
                id={id}
                className="scroll-mt-24 text-[21px] leading-[1.2] font-bold tracking-[-0.01em] text-primary md:text-[26px]"
              >
                {title}
              </h2>
              <div className="mt-3 md:mt-[18px]">{content}</div>
            </section>
          ))}
        </div>
        <div className="mt-[22px] md:mt-0 md:pt-10">{aside}</div>
      </div>
    </Container>
  );
}
