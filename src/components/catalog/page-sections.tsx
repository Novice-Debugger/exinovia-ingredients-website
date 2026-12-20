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
 * The text sections of an ingredient page: tabs from `md` (one section at a time) and an accordion
 * on phones (first section open). Every section is in the HTML either way; `#<id>` opens one.
 */
export function PageSections({ sections, aside }: { sections: PageSection[]; aside: ReactNode }) {
  const first = sections[0]?.id ?? "";
  const [open, setOpen] = useState<Record<string, boolean>>({ [first]: true });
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
      setOpen((value) => ({ ...value, [id]: true }));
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
    <Container size="wide">
      <div
        role="tablist"
        aria-label="About this ingredient"
        className="mt-6 flex gap-[30px] border-b border-line max-md:hidden lg:mt-11"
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
                "-mb-px cursor-pointer border-b-2 pb-3.5 text-[15px] transition-colors hover:text-teal-text",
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
        <div className="max-md:pt-2 md:pt-8 lg:pt-10">
          {sections.map(({ id, title, content }) => {
            const expanded = !!open[id];
            return (
              <section
                key={id}
                id={`${id}-panel`}
                role="tabpanel"
                aria-labelledby={id}
                className={cn("max-md:border-b max-md:border-line", id !== active && "md:hidden")}
              >
                <h2
                  id={id}
                  className="scroll-mt-24 text-lg font-bold tracking-[-0.01em] text-primary md:text-[26px] md:leading-[1.2]"
                >
                  <span className="max-md:hidden">{title}</span>
                  <button
                    type="button"
                    aria-expanded={expanded}
                    aria-controls={`${id}-content`}
                    onClick={() => setOpen((value) => ({ ...value, [id]: !expanded }))}
                    className="flex w-full items-center justify-between py-[18px] text-left md:hidden"
                  >
                    {title}
                    <span
                      aria-hidden="true"
                      className="relative size-7 shrink-0 rounded-full bg-ice"
                    >
                      <span className="absolute inset-x-2 top-[13px] h-0.5 rounded-full bg-teal" />
                      <span
                        className={cn(
                          "absolute inset-y-2 left-[13px] w-0.5 rounded-full bg-teal transition-transform duration-200",
                          expanded && "scale-y-0",
                        )}
                      />
                    </span>
                  </button>
                </h2>
                <div
                  id={`${id}-content`}
                  className={cn("max-md:pb-5 md:mt-[18px]", !expanded && "max-md:hidden")}
                >
                  {content}
                </div>
              </section>
            );
          })}
        </div>
        <div className="max-md:hidden md:pt-10">{aside}</div>
      </div>
    </Container>
  );
}
