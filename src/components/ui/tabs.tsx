"use client";

import { type KeyboardEvent, type ReactNode, useEffect, useRef, useState } from "react";
import { cn } from "@/lib/utils";

export interface TabItem {
  /** Also the tab's address: `#<id>` opens it, from this page or a link elsewhere. */
  id: string;
  label: string;
  content: ReactNode;
}

/**
 * Accessible tabs (WAI-ARIA tabs pattern: arrow keys, Home and End move between tabs). Every panel
 * is rendered on the server, so all content is in the HTML; inactive panels are hidden.
 */
export function Tabs({ label, tabs }: { label: string; tabs: TabItem[] }) {
  const [active, setActive] = useState(tabs[0]!.id);
  const buttons = useRef<(HTMLButtonElement | null)[]>([]);

  // Follow `#<tab id>` links (and the address on arrival).
  useEffect(() => {
    const followHash = () => {
      const tab = tabs.find((t) => `#${t.id}` === window.location.hash);
      if (tab) setActive(tab.id);
    };
    const frame = requestAnimationFrame(followHash);
    window.addEventListener("hashchange", followHash);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("hashchange", followHash);
    };
  }, [tabs]);

  const select = (index: number, focus = false) => {
    const tab = tabs[index]!;
    setActive(tab.id);
    window.history.replaceState(window.history.state, "", `#${tab.id}`);
    if (focus) buttons.current[index]?.focus();
  };

  const onKeyDown = (event: KeyboardEvent, index: number) => {
    const last = tabs.length - 1;
    const next = {
      ArrowRight: index === last ? 0 : index + 1,
      ArrowLeft: index === 0 ? last : index - 1,
      Home: 0,
      End: last,
    }[event.key];
    if (next === undefined) return;
    event.preventDefault();
    select(next, true);
  };

  return (
    <div>
      <div
        role="tablist"
        aria-label={label}
        className="inline-flex max-w-full gap-1 overflow-x-auto rounded-lg bg-surface-strong p-1"
      >
        {tabs.map((tab, index) => (
          <button
            key={tab.id}
            ref={(element) => {
              buttons.current[index] = element;
            }}
            type="button"
            role="tab"
            id={tab.id}
            aria-selected={active === tab.id}
            aria-controls={`${tab.id}-panel`}
            tabIndex={active === tab.id ? 0 : -1}
            onClick={() => select(index)}
            onKeyDown={(event) => onKeyDown(event, index)}
            className={cn(
              "scroll-mt-32 rounded-md px-4 py-2.5 text-sm font-semibold whitespace-nowrap transition-colors sm:px-6",
              active === tab.id
                ? "bg-canvas text-primary shadow-sm"
                : "text-ink-muted hover:text-ink",
            )}
          >
            {tab.label}
          </button>
        ))}
      </div>
      {tabs.map((tab) => (
        <div
          key={tab.id}
          role="tabpanel"
          id={`${tab.id}-panel`}
          aria-labelledby={tab.id}
          hidden={active !== tab.id}
          tabIndex={0}
        >
          {tab.content}
        </div>
      ))}
    </div>
  );
}
