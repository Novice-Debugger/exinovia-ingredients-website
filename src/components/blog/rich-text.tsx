import Link from "next/link";
import type { ReactNode } from "react";
import { getCatalog } from "@/lib/catalog";
import { productHref } from "@/lib/catalog/links";

const LINK = /\[([^\]]+)\]\(([^)\s]+)\)/g;

const linkClass =
  "font-semibold text-teal-text underline underline-offset-[3px] hover:text-primary";

/**
 * Article text with its links: `[text](ingredient:<slug>)` goes to the ingredient's catalogue page,
 * `[text](https://…)` opens the outside page. A link to an unknown ingredient stays plain text.
 */
export function RichText({ text }: { text: string }) {
  const parts: ReactNode[] = [];
  let last = 0;
  for (const match of text.matchAll(LINK)) {
    const [whole, label = "", target = ""] = match;
    parts.push(text.slice(last, match.index));
    last = match.index + whole.length;
    if (target.startsWith("ingredient:")) {
      const product = getCatalog().getProduct(target.slice("ingredient:".length));
      parts.push(
        product ? (
          <Link key={match.index} href={productHref(product)} className={linkClass}>
            {label}
          </Link>
        ) : (
          label
        ),
      );
    } else {
      parts.push(
        <a key={match.index} href={target} rel="noopener" className={linkClass}>
          {label}
        </a>,
      );
    }
  }
  parts.push(text.slice(last));
  return <>{parts}</>;
}

/** The text without link syntax, for cards and structured data. */
export const plainText = (text: string) => text.replace(LINK, "$1");
