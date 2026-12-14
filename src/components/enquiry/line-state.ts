import { quantityConfig } from "@/config/quantities";
import type { LineInput } from "@/lib/enquiry/schema";

/** Editable state of one ingredient row (quantities stay strings while typing). */
export interface LineState {
  key: string;
  name: string;
  specification: string;
  quantity: string;
  unit: string;
  packaging: string;
}

// React keys only (never rendered to HTML), so a simple counter keeps prerendering deterministic.
let lineSequence = 0;
const newLineKey = () => `line-${++lineSequence}`;

/** Unique id for one submission attempt. Call only in event handlers, never during render. */
export const newSubmissionId = () =>
  typeof crypto !== "undefined" && "randomUUID" in crypto
    ? crypto.randomUUID()
    : `${Date.now().toString(16)}-${Math.random().toString(16).slice(2)}`;

export const emptyLine = (name = ""): LineState => ({
  key: newLineKey(),
  name,
  specification: "",
  quantity: "",
  unit: quantityConfig.defaultUnit,
  packaging: "",
});

export const isBlankLine = (line: LineState) =>
  !line.name.trim() &&
  !line.specification.trim() &&
  !line.quantity.trim() &&
  !line.packaging.trim();

/** Converts a typed row into the API shape, linking it to a catalogue product on an exact name match. */
export function toLineInput(line: LineState, productSlugByName: Map<string, string>): LineInput {
  const name = line.name.trim();
  const quantity = line.quantity.trim() === "" ? undefined : Number(line.quantity);
  return {
    productSlug: productSlugByName.get(name.toLowerCase()),
    name: name || undefined,
    specification: line.specification.trim() || undefined,
    quantity,
    unit: quantity !== undefined ? line.unit : undefined,
    packaging: line.packaging.trim() || undefined,
  };
}
