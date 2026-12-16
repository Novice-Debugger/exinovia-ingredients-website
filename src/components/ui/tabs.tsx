"use client";

import { type KeyboardEvent, type ReactNode, useEffect, useRef, useState } from "react";
import { cn } from "@/lib/utils";

export interface TabItem {
  /** Also the tab's address when `syncHash` is on: `#<id>` opens it, from this page or elsewhere. */
  id: string;
  label: string;
  /** Shorter label for phones (`pills` variant). */
  shortLabel?: string;
  /** Number shown beside the label from `lg` (`pills` variant). */
  count?: number;
  content: ReactNode;
}

const styles = {
  segmented: {
    list: "inline-flex max-w-full gap-1 overflow-x-auto rounded-lg bg-surface-strong p-1",
    tab: "scroll-mt-32 rounded-md px-4 py-2.5 text-sm font-semibold whitespace-nowrap transition-colors sm:px-6",
    active: "bg-canvas text-primary shadow-sm",
    idle: "text-ink-muted hover:text-ink",
  },
  // The 2026 design: an equal-width track on phones, a pill bar with counts from lg.
  pills: {
    list: "flex w-full gap-1 rounded-[14px] bg-haze p-1 lg:inline-flex lg:w-auto lg:gap-1.5 lg:rounded-full lg:border lg:border-line lg:bg-surface lg:p-[5px]",
    tab: "flex h-[42px] flex-1 items-center justify-center gap-2 rounded-[11px] text-sm font-semibold whitespace-nowrap transition-colors lg:h-[46px] lg:flex-none lg:rounded-full lg:px-3.5 xl:px-5 xl:text-[15px]",
    active: "bg-primary text-white shadow-pill",
    idle: "text-primary hover:text-teal",
  },
};

/**
 * Accessible tabs (WAI-ARIA tabs pattern: arrow keys, Home and End move between tabs). Every panel
 * is rendered on the server, so all content is in the HTML; inactive panels are hidden.
 */
export function Tabs({
  label,
  tabs,
  variant = "segmented",
  syncHash = true,
  panelClassName,
}: {
  label: string;
  tabs: TabItem[];
  variant?: keyof typeof styles;
  /** Keep the address bar's `#<tab id>` in step with the open tab. */
  syncHash?: boolean;
  panelClassName?: string;
}) {
  const [active, setActive] = useState(tabs[0]!.id);
  const buttons = useRef<(HTMLButtonElement | null)[]>([]);
  const style = styles[variant];

  // Follow `#<tab id>` links (and the address on arrival).
  useEffect(() => {
    if (!syncHash) return;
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
  }, [tabs, syncHash]);

  const select = (index: number, focus = false) => {
    const tab = tabs[index]!;
    setActive(tab.id);
    if (syncHash) window.history.replaceState(window.history.state, "", `#${tab.id}`);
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
      <div role="tablist" aria-label={label} className={style.list}>
        {tabs.map((tab, index) => {
          const selected = active === tab.id;
          return (
            <button
              key={tab.id}
              ref={(element) => {
                buttons.current[index] = element;
              }}
              type="button"
              role="tab"
              id={tab.id}
              aria-selected={selected}
              aria-controls={`${tab.id}-panel`}
              tabIndex={selected ? 0 : -1}
              onClick={() => select(index)}
              onKeyDown={(event) => onKeyDown(event, index)}
              className={cn(style.tab, selected ? style.active : style.idle)}
            >
              {tab.shortLabel ? (
                <>
                  <span className="lg:hidden">{tab.shortLabel}</span>
                  <span className="max-lg:hidden">{tab.label}</span>
                </>
              ) : (
                tab.label
              )}
              {tab.count !== undefined && (
                <span
                  className={cn(
                    "h-[22px] min-w-[22px] rounded-full px-1.5 text-center text-xs leading-[22px] font-bold max-lg:hidden",
                    selected ? "bg-white/20 text-white" : "bg-haze text-primary",
                  )}
                >
                  {tab.count}
                </span>
              )}
            </button>
          );
        })}
      </div>
      {tabs.map((tab) => (
        <div
          key={tab.id}
          role="tabpanel"
          id={`${tab.id}-panel`}
          aria-labelledby={tab.id}
          hidden={active !== tab.id}
          tabIndex={0}
          className={panelClassName}
        >
          {tab.content}
        </div>
      ))}
    </div>
  );
}
