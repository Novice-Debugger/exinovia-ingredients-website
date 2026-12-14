"use client";

import { useSearchParams } from "next/navigation";
import { EnquiryForm } from "./enquiry-form";
import { emptyLine } from "./line-state";

/** Custom sourcing form, prefilled with a search term carried from "no results" (?q=). */
export function SourcingFormFromUrl() {
  const query = useSearchParams().get("q")?.trim() ?? "";
  return (
    <EnquiryForm
      key={query}
      kind="sourcing"
      initialFields={query ? { ingredients: query } : undefined}
    />
  );
}

/** Multiple-requirements form, optionally starting with a catalogue ingredient (?ingredient=slug). */
export function RequirementsFormFromUrl({
  catalogue,
}: {
  catalogue: { slug: string; name: string }[];
}) {
  const slug = useSearchParams().get("ingredient") ?? "";
  const match = catalogue.find((item) => item.slug === slug);
  return (
    <EnquiryForm
      key={slug}
      kind="requirements"
      catalogue={catalogue}
      initialLines={match ? [emptyLine(match.name)] : undefined}
    />
  );
}
