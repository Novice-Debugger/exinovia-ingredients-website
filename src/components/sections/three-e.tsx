import { brand } from "@content/brand";
import { ArrowRight, RotateCcw } from "lucide-react";
import { Container } from "@/components/ui/container";

/** Explore. Evolve. Empower. as a three-part cycle on a brand-coloured band. */
export function ThreeE({ eyebrow, subtitle }: { eyebrow: string; subtitle: string }) {
  return (
    <section className="relative overflow-hidden bg-brand-gradient py-20">
      <div className="absolute inset-0 bg-molecule-pattern opacity-60" aria-hidden="true" />
      <Container className="relative">
        <p className="text-sm font-semibold tracking-wide text-accent uppercase">{eyebrow}</p>
        <h2 className="mt-2 text-3xl font-bold text-white sm:text-4xl">{brand.tagline.text}</h2>
        <p className="mt-3 text-lg text-white/75">{subtitle}</p>
        <ol className="mt-10 grid gap-4 lg:grid-cols-3">
          {brand.threeE.map((item, index) => (
            <li
              key={item.word}
              className="relative rounded-card border border-white/15 bg-white/[0.06] p-6 backdrop-blur-sm"
            >
              <p className="font-display text-2xl font-bold text-white">{item.word}</p>
              <p className="mt-1 text-sm font-semibold text-accent">
                {item.theme} · {item.value}
              </p>
              <p className="mt-3 text-sm leading-relaxed text-white/75">{item.body}</p>
              {index < brand.threeE.length - 1 && (
                <ArrowRight
                  aria-hidden="true"
                  className="absolute top-1/2 -right-4 z-10 hidden size-5 -translate-y-1/2 text-accent lg:block"
                />
              )}
            </li>
          ))}
        </ol>
        <p className="mt-6 inline-flex items-center gap-2 text-sm text-white/70">
          <RotateCcw className="size-4 text-accent" aria-hidden="true" /> {brand.progressCycle}
        </p>
      </Container>
    </section>
  );
}
