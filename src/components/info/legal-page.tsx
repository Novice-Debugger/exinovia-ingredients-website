import Link from "next/link";
import { Fragment } from "react";
import { Container } from "@/components/ui/container";
import { Icon } from "@/components/ui/icon";
import {
  formatLongDate,
  type LegalBlock,
  type LegalDocument,
  parseInlineLinks,
} from "@/lib/content/info-pages";
import { fill } from "@/lib/content/tokens";
import { ContactCard } from "./contact-card";
import { InfoBand } from "./info-band";

/** Privacy policy and terms of use: band, "On this page" list and numbered sections. */
export function LegalPage({ doc }: { doc: LegalDocument }) {
  const toc = (
    <ol className="flex flex-col gap-0.5 text-[14.5px] font-medium text-ink-soft">
      {doc.sections.map((section, index) => (
        <li key={section.id}>
          <a
            href={`#${section.id}`}
            className="flex gap-2.5 rounded-lg px-2 py-1.5 transition-colors hover:bg-surface hover:text-primary"
          >
            <span className="w-5 shrink-0 text-right font-semibold text-teal-text tabular-nums">
              {index + 1}.
            </span>
            {section.heading}
          </a>
        </li>
      ))}
    </ol>
  );

  return (
    <>
      <InfoBand
        id="legal-title"
        crumbs={[{ label: doc.crumb, href: doc.path }]}
        eyebrow="Legal"
        title={doc.title}
        accent={doc.accent}
        intro={
          <>
            <p>{fill(doc.intro)}</p>
            <p className="mt-4 inline-flex items-center gap-2 rounded-full bg-white/12 px-3.5 py-1.5 text-[13px] font-semibold text-white">
              Last updated <time dateTime={doc.lastUpdated}>{formatLongDate(doc.lastUpdated)}</time>
            </p>
          </>
        }
      />

      <Container
        size="wide"
        className="mt-8 lg:mt-14 lg:grid lg:grid-cols-[280px_minmax(0,1fr)] lg:items-start lg:gap-12 xl:grid-cols-[340px_minmax(0,1fr)] xl:gap-[72px]"
      >
        <aside className="lg:sticky lg:top-[124px]">
          {/* Phones and tablets: a collapsible list. */}
          <details className="group rounded-[18px] border border-line bg-canvas lg:hidden">
            <summary className="flex h-14 cursor-pointer list-none items-center justify-between px-[18px] font-display text-[15px] font-bold text-primary [&::-webkit-details-marker]:hidden">
              On this page
              <Icon
                name="chevron-down"
                strokeWidth={2}
                className="size-[18px] transition-transform group-open:rotate-180"
              />
            </summary>
            <nav aria-label="On this page" className="px-2.5 pb-3">
              {toc}
            </nav>
          </details>
          <nav aria-label="On this page" className="max-lg:hidden">
            <h2 className="px-2 text-xs font-bold tracking-[0.14em] text-ink-subtle uppercase">
              On this page
            </h2>
            <div className="mt-3">{toc}</div>
          </nav>
          <ContactCard
            title="Questions about this page?"
            body="Write to us or call our team."
            className="mt-8 max-lg:hidden"
          />
        </aside>

        <article className="mt-8 max-w-[760px] lg:mt-0">
          {doc.sections.map((section, index) => (
            <section
              key={section.id}
              id={section.id}
              aria-labelledby={`${section.id}-title`}
              className="motion-rise scroll-mt-28 border-b border-hairline py-7 first:pt-0 last:border-b-0 lg:py-9"
            >
              <h2
                id={`${section.id}-title`}
                className="flex gap-3 font-display text-[1.25rem] leading-[1.25] font-bold tracking-[-0.01em] text-primary lg:text-[1.5rem]"
              >
                <span className="font-accent font-light text-teal-text italic tabular-nums">
                  {String(index + 1).padStart(2, "0")}
                </span>
                {section.heading}
              </h2>
              <div className="mt-3.5 space-y-3.5 text-[15px] leading-[1.7] text-ink-muted lg:text-base">
                {section.blocks.map((block, blockIndex) => (
                  <Block key={blockIndex} block={block} />
                ))}
              </div>
            </section>
          ))}
          <ContactCard
            title="Questions about this page?"
            body="Write to us or call our team."
            className="mt-6 lg:hidden"
          />
        </article>
      </Container>
    </>
  );
}

function Block({ block }: { block: LegalBlock }) {
  if (typeof block === "string") {
    return (
      <p>
        <InlineText text={block} />
      </p>
    );
  }
  return (
    <ul className="space-y-2 pl-1">
      {block.list.map((item) => (
        <li key={item} className="flex gap-3">
          <span aria-hidden="true" className="mt-[0.7em] size-1.5 shrink-0 rounded-full bg-teal" />
          <span>
            <InlineText text={item} />
          </span>
        </li>
      ))}
    </ul>
  );
}

function InlineText({ text }: { text: string }) {
  const linkClass =
    "font-semibold break-words text-primary underline decoration-line-strong underline-offset-4 hover:text-teal-text hover:decoration-current";
  return parseInlineLinks(fill(text)).map((part, index) =>
    "href" in part ? (
      part.href.startsWith("/") ? (
        <Link key={index} href={part.href} className={linkClass}>
          {part.text}
        </Link>
      ) : (
        <a key={index} href={part.href} className={linkClass}>
          {part.text}
        </a>
      )
    ) : (
      <Fragment key={index}>{part.text}</Fragment>
    ),
  );
}
