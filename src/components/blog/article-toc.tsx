"use client";

import { useEffect, useState } from "react";
import { Icon } from "@/components/ui/icon";
import { cn } from "@/lib/utils";

interface Entry {
  id: string;
  heading: string;
}

/** Follows the section being read, so the list can mark it. */
function useCurrentSection(entries: Entry[]) {
  const [current, setCurrent] = useState(entries[0]?.id);
  useEffect(() => {
    const headings = entries.flatMap(({ id }) => document.getElementById(id) ?? []);
    if (headings.length === 0) return;
    const update = () => {
      // The last heading above the upper third of the screen.
      const line = window.innerHeight / 3;
      let id = headings[0]!.id;
      for (const heading of headings) {
        if (heading.getBoundingClientRect().top <= line) id = heading.id;
      }
      setCurrent(id);
    };
    update();
    window.addEventListener("scroll", update, { passive: true });
    window.addEventListener("resize", update);
    return () => {
      window.removeEventListener("scroll", update);
      window.removeEventListener("resize", update);
    };
  }, [entries]);
  return current;
}

/** "In this article": a sticky list beside the text from `lg`, above it on tablets. */
export function ArticleToc({ entries, className }: { entries: Entry[]; className?: string }) {
  const current = useCurrentSection(entries);
  return (
    <nav aria-labelledby="toc-title" className={className}>
      <h2
        id="toc-title"
        className="font-sans text-[11.5px] font-bold tracking-[0.14em] text-ink-subtle uppercase"
      >
        In this article
      </h2>
      <ol className="mt-3 border-l-2 border-line">
        {entries.map((entry) => {
          const active = entry.id === current;
          return (
            <li key={entry.id}>
              <a
                href={`#${entry.id}`}
                aria-current={active ? "location" : undefined}
                className={cn(
                  "-ml-0.5 block border-l-2 py-[7px] pl-3.5 text-sm leading-[1.4] transition-colors",
                  active
                    ? "border-accent font-bold text-primary"
                    : "border-transparent font-medium text-ink-muted hover:text-primary",
                )}
              >
                {entry.heading}
              </a>
            </li>
          );
        })}
      </ol>
    </nav>
  );
}

/** The same list on phones, folded away until opened. */
export function ArticleTocFolded({ entries, className }: { entries: Entry[]; className?: string }) {
  return (
    <details className={cn("group rounded-[14px] border border-line bg-surface/60", className)}>
      <summary className="flex cursor-pointer list-none items-center justify-between px-4 py-3.5 text-sm font-bold text-primary [&::-webkit-details-marker]:hidden">
        In this article
        <Icon
          name="chevron-down"
          strokeWidth={2}
          className="size-4 transition-transform group-open:rotate-180"
        />
      </summary>
      <ol className="list-decimal px-4 pb-3.5 pl-[34px] text-sm leading-[1.9] font-medium text-ink-muted">
        {entries.map((entry) => (
          <li key={entry.id}>
            <a href={`#${entry.id}`} className="hover:text-primary">
              {entry.heading}
            </a>
          </li>
        ))}
      </ol>
    </details>
  );
}
