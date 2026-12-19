import { ArrowRight } from "lucide-react";
import { LogoMark } from "@/components/brand/logo-mark";
import { HeaderSearch } from "@/components/layout/header-search";
import { ButtonLink } from "@/components/ui/button";
import { Container } from "@/components/ui/container";

export default function NotFound() {
  return (
    <Container className="flex flex-col items-center py-24 text-center">
      <LogoMark id="not-found" className="h-20 w-auto opacity-90" />
      <h1 className="mt-8 text-3xl font-bold text-ink">This page could not be found</h1>
      <p className="mt-3 max-w-md text-ink-muted">
        The ingredient or page may have moved. Search the portfolio, or explore all ingredients.
      </p>
      <HeaderSearch className="mt-8 w-full max-w-sm" inputClassName="h-12 w-full" />
      <ButtonLink href="/ingredients" className="mt-6">
        Explore Our Ingredients <ArrowRight className="size-4" aria-hidden="true" />
      </ButtonLink>
    </Container>
  );
}
