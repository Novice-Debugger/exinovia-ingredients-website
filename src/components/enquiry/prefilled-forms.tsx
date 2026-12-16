"use client";

import { useSearchParams } from "next/navigation";
import { EnquiryForm } from "./enquiry-form";
import { emptyLine } from "./line-state";

/**
 * Multiple-requirements form, optionally starting with a catalogue ingredient (?ingredient=slug) or
 * a search term that found nothing (?q=).
 */
export function RequirementsFormFromUrl({
  catalogue,
}: {
  catalogue: { slug: string; name: string }[];
}) {
  const params = useSearchParams();
  const slug = params.get("ingredient") ?? "";
  const query = params.get("q")?.trim() ?? "";
  const ingredient = catalogue.find((item) => item.slug === slug)?.name ?? query;
  return (
    <EnquiryForm
      key={ingredient}
      kind="requirements"
      catalogue={catalogue}
      initialLines={ingredient ? [emptyLine(ingredient)] : undefined}
    />
  );
}
