"use client";

import { useSearchParams } from "next/navigation";
import { useState, useSyncExternalStore } from "react";
import { enquiryListStore } from "@/lib/enquiry/list-store";
import { EnquiryForm } from "./enquiry-form";
import { emptyLine } from "./line-state";

interface Props {
  catalogue: { slug: string; name: string }[];
}

const subscribe = () => () => {};

/**
 * The enquiry form, filled in from the customer's enquiry list, plus an ingredient from the address
 * (?ingredient=slug) or a search that found nothing (?q=).
 */
export function RequirementsForm(props: Props) {
  // The list lives in the browser, so the server renders the empty form first.
  const inBrowser = useSyncExternalStore(
    subscribe,
    () => true,
    () => false,
  );
  return inBrowser ? (
    <PrefilledForm {...props} />
  ) : (
    <EnquiryForm kind="requirements" catalogue={props.catalogue} />
  );
}

function PrefilledForm({ catalogue }: Props) {
  const params = useSearchParams();
  // Read once: later changes to the list must not overwrite what the customer is typing.
  const [initialLines] = useState(() => {
    const list = enquiryListStore.getSnapshot();
    const slug = params.get("ingredient");
    const asked = catalogue.find((item) => item.slug === slug)?.name ?? params.get("q")?.trim();
    const lines = list.map(({ slug: id, name, quantity }) => ({
      // The current catalogue name links the row to its ingredient.
      ...emptyLine(catalogue.find((item) => item.slug === id)?.name ?? name),
      quantity: quantity ? String(quantity) : "",
    }));
    if (asked && !lines.some((line) => line.name === asked)) lines.push(emptyLine(asked));
    return lines;
  });
  return (
    <EnquiryForm
      kind="requirements"
      catalogue={catalogue}
      initialLines={initialLines}
      onSuccess={enquiryListStore.clear}
    />
  );
}
