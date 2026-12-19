"use client";

import { useEffect, useState, type ReactNode } from "react";
import { Container } from "@/components/ui/container";
import { cn } from "@/lib/utils";

interface PageSection {
  id: string;
  tab: string;
  title: string;
  content: ReactNode;
}

/**
 * The text sections of an ingredient page: a row of links to headings on desktop, an accordion
 * (first section open) on phones and tablets. All content is in the page either way.
 */
export function PageSections({
  sections,
  extraTab,
  aside,
}: {
  sections: PageSection[];
  /** Link to a section rendered after this component. */
  extraTab?: { id: string; label: string };
  aside: ReactNode;
}) {
  const first = sections[0]?.id ?? "";
  const [open, setOpen] = useState<Record<string, boolean>>({ [first]: true });
  const [current, setCurrent] = useState(first);
  const tabs = [
    ...sections.map(({ id, tab }) => ({ id, label: tab })),
    ...(extraTab ? [extraTab] : []),
  ];
  const ids = tabs.map((tab) => tab.id).join(" ");

  // Marks the link of the section being read: the last heading above the upper third of the screen.
  useEffect(() => {
    const headings = ids.split(" ").flatMap((id) => document.getElementById(id) ?? []);
    const update = () => {
      const line = window.innerHeight / 3;
      const above = headings.filter((h) => h.getBoundingClientRect().top <= line);
      setCurrent((above[above.length - 1] ?? headings[0])?.id ?? "");
    };
    window.addEventListener("scroll", update, { passive: true });
    return () => window.removeEventListener("scroll", update);
  }, [ids]);

  return (
    <Container size="wide">
      <nav
        aria-label="On this page"
        className="mt-11 flex gap-[30px] border-b border-line max-lg:hidden"
      >
        {tabs.map((tab) => (
          <a
            key={tab.id}
            href={`#${tab.id}`}
            aria-current={tab.id === current ? "true" : undefined}
            className={cn(
              "-mb-px border-b-2 pb-3.5 text-[15px] transition-colors hover:text-teal-text",
              tab.id === current
                ? "border-accent font-bold text-primary"
                : "border-transparent font-medium text-ink-soft",
            )}
          >
            {tab.label}
          </a>
        ))}
      </nav>
      <div className="lg:grid lg:grid-cols-[minmax(0,1fr)_300px] lg:gap-8 xl:grid-cols-[minmax(0,1fr)_400px] xl:gap-14">
        <div className="max-lg:pt-2 lg:pt-10">
          {sections.map(({ id, title, content }) => {
            const expanded = !!open[id];
            return (
              <section
                key={id}
                aria-labelledby={id}
                className="max-lg:border-b max-lg:border-line lg:mb-11 lg:last:mb-0"
              >
                <h2
                  id={id}
                  className="text-lg font-bold tracking-[-0.01em] text-primary lg:text-[26px] lg:leading-[1.2]"
                >
                  <span className="max-lg:hidden">{title}</span>
                  <button
                    type="button"
                    aria-expanded={expanded}
                    aria-controls={`${id}-content`}
                    onClick={() => setOpen((value) => ({ ...value, [id]: !expanded }))}
                    className="flex w-full items-center justify-between py-[18px] text-left lg:hidden"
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
                  className={cn("max-lg:pb-5 lg:mt-[18px]", !expanded && "max-lg:hidden")}
                >
                  {content}
                </div>
              </section>
            );
          })}
        </div>
        <div className="pt-10 max-lg:hidden">{aside}</div>
      </div>
    </Container>
  );
}
