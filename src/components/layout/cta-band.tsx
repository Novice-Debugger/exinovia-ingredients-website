import { ArrowRight } from "lucide-react";
import { ButtonLink } from "@/components/ui/button";
import { Container } from "@/components/ui/container";
import type { Link } from "@/lib/content/types";

export function CtaBand({
  title,
  body,
  primary,
  secondary,
}: {
  title: string;
  body: string;
  primary: Link;
  secondary?: Link;
}) {
  return (
    <Container className="mt-20 sm:mt-24">
      <div className="relative reveal overflow-hidden rounded-3xl bg-brand-gradient px-6 py-12 text-center sm:px-12 sm:py-16">
        <div className="absolute inset-0 bg-molecule-pattern opacity-60" aria-hidden="true" />
        <div className="relative">
          <h2 className="text-2xl font-bold text-white sm:text-3xl">{title}</h2>
          <p className="mx-auto mt-3 max-w-xl text-white/80">{body}</p>
          <div className="mt-8 flex flex-wrap justify-center gap-3">
            <ButtonLink href={primary.href} variant="inverse" size="lg">
              {primary.label} <ArrowRight className="size-4" aria-hidden="true" />
            </ButtonLink>
            {secondary && (
              <ButtonLink
                href={secondary.href}
                size="lg"
                className="border border-white/40 bg-transparent text-white shadow-none hover:bg-white/10"
              >
                {secondary.label}
              </ButtonLink>
            )}
          </div>
        </div>
      </div>
    </Container>
  );
}
