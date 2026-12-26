"use client";

import { useState, type KeyboardEvent, type MouseEvent, type ReactNode } from "react";
import { cn } from "@/lib/utils";

export interface PreviewRow {
  id: string;
  /** Read out when the row is chosen, e.g. "EI-ENQ-2026-10001, NutriQore Wellness". */
  label: string;
  cells: ReactNode[];
}

/** Each row is 54 px and the header 44 px, so ten rows fit the box exactly. */
const ROWS_SHOWN = 10;

/**
 * The enquiry list with a preview panel: the list always shows ten rows (padded with empty ones),
 * and only scrolls when more than ten rows per page are chosen. Clicking a row, or Enter or Space
 * on it, shows that enquiry in the panel; the enquiry number link opens the full page.
 */
export function EnquiryPreviewList({
  head,
  rows,
  panels,
  footer,
  columnCount,
}: {
  head: ReactNode;
  rows: PreviewRow[];
  panels: ReactNode[];
  footer: ReactNode;
  columnCount: number;
}) {
  const [selected, setSelected] = useState(0);
  const current = Math.min(selected, rows.length - 1);
  const choose = (i: number) => setSelected(i);
  const onClick = (event: MouseEvent, i: number) => {
    // Links and buttons inside the row (enquiry number, +n products) do their own thing.
    if ((event.target as HTMLElement).closest("a, button, [tabindex]:not(tr)")) return;
    choose(i);
  };
  const onKeyDown = (event: KeyboardEvent<HTMLTableRowElement>, i: number) => {
    if (event.target !== event.currentTarget) return;
    if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      choose(i);
    } else if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      event.preventDefault();
      const next = event.currentTarget[
        event.key === "ArrowDown" ? "nextElementSibling" : "previousElementSibling"
      ] as HTMLTableRowElement | null;
      if (next?.tabIndex === 0) next.focus();
    }
  };

  return (
    <div className="flex items-start gap-4">
      <div className="flex min-w-0 flex-1 flex-col overflow-hidden rounded-[14px] border border-crm-line bg-canvas">
        <div className="max-h-[585px] overflow-auto">
          <table className="w-full min-w-[620px] table-fixed border-separate border-spacing-0">
            {head}
            <tbody>
              {rows.map((row, i) => {
                const on = i === current;
                return (
                  <tr
                    key={row.id}
                    tabIndex={0}
                    aria-selected={on}
                    aria-label={row.label}
                    onClick={(event) => onClick(event, i)}
                    onKeyDown={(event) => onKeyDown(event, i)}
                    className={cn(
                      "group/row cursor-pointer focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-primary",
                    )}
                  >
                    {row.cells.map((cell, c) => (
                      <td
                        key={c}
                        className={cn(
                          "h-[54px] border-b border-crm-row px-3 align-middle",
                          on ? "bg-crm-blue-soft/70" : "group-hover/row:bg-crm-hover",
                          c === 0 && on && "shadow-[inset_3px_0_0_var(--color-primary)]",
                        )}
                      >
                        {cell}
                      </td>
                    ))}
                  </tr>
                );
              })}
              {Array.from({ length: Math.max(0, ROWS_SHOWN - rows.length) }, (_, i) => (
                <tr key={`pad-${i}`} aria-hidden="true">
                  {Array.from({ length: columnCount }, (_, c) => (
                    <td key={c} className="h-[54px] border-b border-crm-row" />
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {footer}
      </div>
      <div className="w-[320px] shrink-0 min-[1360px]:w-[360px]">
        {panels.map((panel, i) => (
          <div key={rows[i]?.id ?? i} hidden={i !== current}>
            {panel}
          </div>
        ))}
      </div>
    </div>
  );
}
