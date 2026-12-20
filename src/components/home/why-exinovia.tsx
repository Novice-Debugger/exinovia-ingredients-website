import { company } from "@content/company";
import { homeContent } from "@content/pages/home";
import Image from "next/image";
import Link from "next/link";
import { CheckDot } from "@/components/ui/cert-badge";
import { Container } from "@/components/ui/container";
import { Icon } from "@/components/ui/icon";
import { SectionEyebrow, SectionTitle } from "@/components/ui/section-heading";
import { Topo } from "@/components/ui/topo";
import { getCatalog } from "@/lib/catalog";
import { cn } from "@/lib/utils";

const copy = homeContent.why;

/** "Why Exinovia": four reasons on a light panel that runs off the right edge from `xl`. */
export function WhyExinovia() {
  const link = (
    <Link
      href={copy.link.href}
      className="relative flex h-[50px] items-center justify-center gap-2 rounded-[14px] border-[1.5px] border-line-strong bg-canvas text-[15px] font-semibold text-primary transition-colors hover:border-primary xl:inline-flex xl:h-12 xl:rounded-full xl:px-[22px]"
    >
      {copy.link.label}
      <Icon name="arrow-right" strokeWidth={2} className="size-3.5 text-teal" />
    </Link>
  );

  return (
    <section
      aria-labelledby="why-title"
      className="overflow-hidden pt-12 xl:pt-[104px] xl:pb-[54px]"
    >
      <Container size="wide" className="xl:grid xl:grid-cols-[490px_1fr] xl:gap-14">
        <div className="xl:pt-2">
          <SectionEyebrow>{copy.eyebrow}</SectionEyebrow>
          <SectionTitle
            id="why-title"
            title={copy.title}
            accent={copy.accent}
            size="text-[29px] leading-[1.15] lg:text-[2.625rem] lg:leading-[1.12]"
            className="mt-4 xl:mt-[22px]"
          />
          <p className="mt-3.5 text-[15px] leading-[1.55] text-ink-muted xl:mt-[22px] xl:text-[17px] xl:leading-[1.6]">
            {copy.body}
          </p>
          <div className="mt-[30px] max-md:hidden md:mt-7 xl:mt-[30px]">{link}</div>
          <Image
            src={copy.image.src}
            alt={copy.image.alt}
            width={1586}
            height={992}
            sizes="(min-width: 80rem) 490px, 100vw"
            className="mt-[18px] h-[220px] w-full rounded-[18px] object-cover md:mt-7 md:h-[300px] md:rounded-[22px]"
          />
        </div>

        <div className="relative max-xl:mt-[26px] max-md:-mx-5 max-md:px-5 max-md:pt-[22px] max-md:pb-8 sm:max-md:-mx-8 sm:max-md:px-8 md:max-xl:p-6">
          {/* The panel: full width with rounded top corners on phones, a rounded box on tablets, and
              from xl it starts 32 px left of the cards and runs off the right edge of the page. */}
          <div
            aria-hidden="true"
            className="absolute inset-0 overflow-hidden rounded-t-[28px] bg-surface md:rounded-[32px] xl:-top-12 xl:-right-[100vw] xl:-bottom-[22px] xl:-left-8 xl:rounded-l-[48px] xl:rounded-r-none"
          >
            <Topo name="why" mobile="why-mobile" className="opacity-75" />
          </div>
          <ul className="relative grid gap-3 md:grid-cols-2 md:gap-4">
            {copy.cards.map((card, index) => (
              <li
                key={card.title}
                className={cn(
                  "flex flex-col rounded-[18px] border bg-canvas py-[18px] pr-[18px] pl-4 shadow-tile-sm md:min-h-[246px] md:rounded-[22px] md:px-7 md:pt-7 md:pb-[26px] md:shadow-tile",
                  index === 0 ? "border-cyan-edge" : "border-line",
                )}
              >
                <div className="flex gap-3.5 md:block">
                  <span className="flex size-[42px] shrink-0 items-center justify-center rounded-xl bg-ice md:size-12 md:rounded-[14px]">
                    <Icon name={card.icon} className="size-[21px] text-primary md:size-6" />
                  </span>
                  <div className="min-w-0">
                    <h3 className="mt-px mb-1 font-display text-base leading-[1.3] font-bold text-wrap text-primary md:mt-5 md:mb-2 md:text-xl md:leading-tight">
                      {card.title}
                    </h3>
                    <p className="text-sm leading-normal text-ink-muted md:text-[15px] md:leading-[1.55]">
                      {card.body}
                    </p>
                  </div>
                </div>
                <CardDetail detail={card.detail} />
              </li>
            ))}
          </ul>
          <div className="mt-[18px] md:hidden">{link}</div>
        </div>
      </Container>
    </section>
  );
}

function CardDetail({ detail }: { detail: (typeof copy.cards)[number]["detail"] }) {
  if (detail === "scale") {
    return (
      <div className="mt-3.5 md:mt-auto md:pt-[22px]">
        <QuantityScale steps={copy.scale} />
      </div>
    );
  }
  const content =
    detail === "categories" ? (
      <ul className="flex gap-2" aria-label="Ingredient categories">
        {getCatalog().segments.map((segment) => (
          <li
            key={segment.id}
            title={segment.label}
            className="flex size-[34px] items-center justify-center rounded-[10px] bg-frost"
          >
            <Icon name={segment.icon} className="size-[18px] text-teal" />
            <span className="sr-only">{segment.label}</span>
          </li>
        ))}
      </ul>
    ) : detail === "certifications" ? (
      <ul className="flex flex-wrap gap-2">
        {company.certifications.map((cert) => (
          <li
            key={cert.name}
            className="inline-flex items-center gap-1.5 rounded-full bg-frost py-1.5 pr-[11px] pl-2 text-[12.5px] font-semibold text-primary"
          >
            <CheckDot />
            {cert.name}
          </li>
        ))}
      </ul>
    ) : (
      <p className="inline-flex items-center gap-2 text-[13px] font-semibold text-primary">
        <Icon name="map-pin" className="size-[18px] text-teal" />
        {company.location.country}
      </p>
    );
  // Phones show the reason only; the details join from md.
  return <div className="mt-auto pt-[22px] max-md:hidden">{content}</div>;
}

/** "1 kg → Bulk" scale: the first step is reached, the rest are still ahead. */
function QuantityScale({ steps }: { steps: string[] }) {
  const positions = ["4%", "36%", "68%", "97%"];
  return (
    <div
      className="relative h-9 w-full"
      aria-label={`Quantities from ${steps.join(" to ")}`}
      role="img"
    >
      <span
        aria-hidden="true"
        className="absolute inset-x-0 top-1 h-0.5 rounded-full bg-[linear-gradient(90deg,var(--color-accent),var(--color-line-strong)_55%)]"
      />
      {steps.map((step, index) => (
        <span key={step} aria-hidden="true">
          <span
            style={{ left: positions[index] }}
            className={cn(
              "absolute top-px -ml-1 size-2 rounded-full border-2",
              index === 0 ? "border-accent bg-accent" : "border-rail bg-canvas",
            )}
          />
          <span
            style={{ left: positions[index] }}
            className={cn(
              "absolute top-4 text-[11.5px] font-semibold",
              index === steps.length - 1 ? "-translate-x-full" : "-translate-x-1/2",
              index === 0 ? "text-teal-text" : "text-ink-subtle",
            )}
          >
            {step}
          </span>
        </span>
      ))}
    </div>
  );
}
