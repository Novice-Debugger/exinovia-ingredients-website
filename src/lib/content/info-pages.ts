import type { FaqItem } from "./types";

/**
 * A block of legal text: a paragraph, or a bulleted list. Text may contain content tokens
 * (`{companyName}`, `{companyEmail}`, …) and inline links written as `[label](/path)`.
 */
export type LegalBlock = string | { list: string[] };

export interface LegalSection {
  /** Anchor for the "On this page" list. */
  id: string;
  heading: string;
  blocks: LegalBlock[];
}

/** Privacy policy, terms of use and similar pages. */
export interface LegalDocument {
  title: string;
  /** Closing phrase of the page heading, in the accent typeface. */
  accent: string;
  /** Short label for the breadcrumb. */
  crumb: string;
  path: string;
  /** Meta description. */
  description: string;
  /** Introduction shown in the page band. */
  intro: string;
  /** ISO date (YYYY-MM-DD). */
  lastUpdated: string;
  sections: LegalSection[];
}

/** A topic on the FAQ page. */
export interface FaqGroup {
  id: string;
  title: string;
  items: FaqItem[];
}

/** "20 December 2026" from "2026-12-20". */
export function formatLongDate(iso: string): string {
  return new Intl.DateTimeFormat("en-GB", {
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  }).format(new Date(`${iso}T00:00:00Z`));
}

export type InlinePart = { text: string } | { text: string; href: string };

/** Splits text with `[label](/path)` links into plain and linked parts. */
export function parseInlineLinks(text: string): InlinePart[] {
  const parts: InlinePart[] = [];
  const pattern = /\[([^\]]+)\]\(([^)\s]+)\)/g;
  let last = 0;
  for (const match of text.matchAll(pattern)) {
    if (match.index > last) parts.push({ text: text.slice(last, match.index) });
    parts.push({ text: match[1]!, href: match[2]! });
    last = match.index + match[0].length;
  }
  if (last < text.length) parts.push({ text: text.slice(last) });
  return parts;
}
