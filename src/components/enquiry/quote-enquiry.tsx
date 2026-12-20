"use client";

import { company } from "@content/company";
import { enquiryPage, nextSteps } from "@content/pages/enquiry-contact";
import { LoaderCircle } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import {
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
  type FormEvent,
  type ReactNode,
  type Ref,
} from "react";
import { HoneypotField } from "@/components/forms/form-fields";
import { useSubmission } from "@/components/forms/use-submission";
import { Container } from "@/components/ui/container";
import { Icon } from "@/components/ui/icon";
import { Topo } from "@/components/ui/topo";
import { enquiryKinds, HONEYPOT_FIELD } from "@/config/enquiries";
import { CATALOGUE_PATH } from "@/lib/catalog/links";
import { enquiryListStore, type EnquiryListItem } from "@/lib/enquiry/list-store";
import { buildEnquirySchema, type LineInput } from "@/lib/enquiry/schema";
import { issuesToFieldErrors, type FieldErrors } from "@/lib/forms/fields";
import { cn, telLink } from "@/lib/utils";
import {
  ConsentField,
  FieldError,
  focusFirstInvalid,
  Label,
  PrivacyNote,
  SelectField,
  SubmissionAlert,
  TextAreaField,
  TextField,
  withDialCode,
} from "./form-parts";
import { newSubmissionId } from "./line-state";
import { useEnquiryList } from "./use-enquiry-list";

export interface CatalogueEntry {
  slug: string;
  name: string;
  inci?: string;
  cas?: string;
}

const kind = enquiryKinds.requirements;
const copy = enquiryPage;
const MAX_KG = 100_000;

function optionsOf(name: string): string[] {
  const field = kind.fields.find((f) => f.name === name);
  return field && "options" in field ? field.options : [];
}
const field = (name: string) => kind.fields.find((f) => f.name === name)!;
const consentText = optionsOf("consent")[0]!;

/** One ingredient in the enquiry. Quantities are kilograms, kept as typed. */
interface Line {
  key: string;
  slug?: string;
  name: string;
  detail?: string;
  quantity: string;
  spec: string;
}

let lineSequence = 0;
const lineKey = () => `line-${++lineSequence}`;

const detailOf = (item: CatalogueEntry) =>
  [item.inci, item.cas && `CAS ${item.cas}`].filter(Boolean).join(" · ") || undefined;

const kgFormat = new Intl.NumberFormat("en-IN", { maximumFractionDigits: 2 });

/** Which part of the form (mobile step) an error belongs to. */
const requirementKeys = ["need", "industry", "timeline", "application"].map((k) => `fields.${k}`);
const stepOf = (key: string) =>
  key.startsWith("lines") ? 0 : requirementKeys.includes(key) ? 1 : 2;

const phoneQuery = "(width < 48rem)";
const isPhone = () => window.matchMedia(phoneQuery).matches;
const isWide = () => !isPhone();
function subscribeWide(onChange: () => void) {
  const query = window.matchMedia(phoneQuery);
  query.addEventListener("change", onChange);
  return () => query.removeEventListener("change", onChange);
}

const subscribe = () => () => {};

/**
 * The enquiry page below its header: three numbered parts beside a summary from `md`, three steps
 * on phones, and the thank-you screen once the enquiry is registered. The ingredients start from
 * the customer's enquiry list (kept in the browser), plus ?ingredient=slug or ?q= from the address.
 */
export function QuoteEnquiry({
  catalogue,
  hero,
}: {
  catalogue: CatalogueEntry[];
  hero: ReactNode;
}) {
  const inBrowser = useSyncExternalStore(
    subscribe,
    () => true,
    () => false,
  );
  // The list lives in the browser, so the server renders the form without it.
  return (
    <QuoteForm
      key={inBrowser ? "browser" : "server"}
      catalogue={catalogue}
      hero={hero}
      fromList={inBrowser}
    />
  );
}

function QuoteForm({
  catalogue,
  hero,
  fromList,
}: {
  catalogue: CatalogueEntry[];
  hero: ReactNode;
  fromList: boolean;
}) {
  const id = `enq-${useId().replace(/:/g, "")}`;
  const formRef = useRef<HTMLFormElement>(null);
  const addRef = useRef<HTMLInputElement>(null);
  const doneRef = useRef<HTMLHeadingElement>(null);
  const submissionId = useRef("");
  const list = useEnquiryList();
  const wide = useSyncExternalStore(subscribeWide, isWide, () => false);

  const bySlug = useMemo(() => new Map(catalogue.map((item) => [item.slug, item])), [catalogue]);
  const byName = useMemo(() => {
    const map = new Map<string, CatalogueEntry>();
    for (const item of catalogue) {
      for (const key of [item.cas, item.inci, item.name]) if (key) map.set(key.toLowerCase(), item);
    }
    return map;
  }, [catalogue]);

  const fromCatalogue = (item: CatalogueEntry, quantity?: number): Line => ({
    key: lineKey(),
    slug: item.slug,
    name: item.name,
    detail: detailOf(item),
    quantity: String(quantity ?? 1),
    spec: "",
  });

  const fromSaved = (saved: EnquiryListItem): Line => {
    const item = bySlug.get(saved.slug);
    return item
      ? fromCatalogue(item, saved.quantity)
      : { key: lineKey(), name: saved.name, quantity: String(saved.quantity ?? 1), spec: "" };
  };

  const [lines, setLines] = useState<Line[]>(() => {
    if (!fromList) return [];
    const initial = enquiryListStore.getSnapshot().map(fromSaved);
    const params = new URLSearchParams(window.location.search);
    const asked = bySlug.get(params.get("ingredient") ?? "");
    const query = params.get("q")?.trim();
    if (asked && !initial.some((line) => line.slug === asked.slug)) {
      initial.push(fromCatalogue(asked));
    } else if (!asked && query && !initial.some((line) => line.name === query)) {
      const match = byName.get(query.toLowerCase());
      initial.push(
        match ? fromCatalogue(match) : { key: lineKey(), name: query, quantity: "1", spec: "" },
      );
    }
    return initial;
  });

  // Next.js keeps this page's state when the customer leaves it, so ingredients added, removed or
  // re-quantified elsewhere (catalogue, ingredient pages, another tab) are merged in on return.
  // Only what changed in the list is applied: typed specifications and other lines are kept.
  const [seenList, setSeenList] = useState(list);
  if (fromList && list !== seenList) {
    setSeenList(list);
    const before = new Map(seenList.map((item) => [item.slug, item]));
    const now = new Map(list.map((item) => [item.slug, item]));
    setLines((previous) => {
      const kept = previous
        .filter((line) => !line.slug || !before.has(line.slug) || now.has(line.slug))
        .map((line) => {
          const saved = line.slug ? now.get(line.slug) : undefined;
          return saved?.quantity !== undefined &&
            saved.quantity !== before.get(saved.slug)?.quantity &&
            Number(line.quantity) !== saved.quantity
            ? { ...line, quantity: String(saved.quantity) }
            : line;
        });
      const present = new Set(kept.map((line) => line.slug));
      const added = list.filter((item) => !present.has(item.slug)).map(fromSaved);
      return added.length > 0 ||
        kept.some((line, index) => line !== previous[index]) ||
        kept.length !== previous.length
        ? [...kept, ...added]
        : previous;
    });
  }

  const [adding, setAdding] = useState("");
  const [contact, setContact] = useState({
    name: "",
    organisation: "",
    email: "",
    phone: "",
  });
  const [fields, setFields] = useState<Record<string, string>>({
    need: optionsOf("need")[0] ?? "",
    industry: "",
    timeline: "",
    application: "",
    deliveryLocation: "",
    gstin: "",
    message: "",
  });
  const [consent, setConsent] = useState(false);
  const [honeypot, setHoneypot] = useState("");
  const [step, setStep] = useState(0);
  const headings = useRef<(HTMLHeadingElement | null)[]>([]);
  const { status, message, fieldErrors, setFieldErrors, reference, submit } = useSubmission(
    `/api/enquiries/${kind.id}`,
  );

  const errorCount = Object.keys(fieldErrors).length;

  // The thank-you screen replaces the page: start at its top, with focus on its heading.
  useEffect(() => {
    if (status !== "success") return;
    window.scrollTo({ top: 0 });
    doneRef.current?.focus();
  }, [status]);
  const setField = (name: string, value: string) =>
    setFields((previous) => ({ ...previous, [name]: value }));
  const setContactField = (name: keyof typeof contact, value: string) =>
    setContact((previous) => ({ ...previous, [name]: value }));

  // ---- Ingredients ---------------------------------------------------------------------------

  function updateLine(key: string, changes: Partial<Line>) {
    setLines((previous) =>
      previous.map((line) => (line.key === key ? { ...line, ...changes } : line)),
    );
  }

  /** Keeps the enquiry list (header count, catalogue) in step with quantities chosen here. */
  function setQuantity(line: Line, text: string) {
    updateLine(line.key, { quantity: text });
    const kg = Number(text);
    if (line.slug && text !== "" && kg > 0 && list.some((item) => item.slug === line.slug)) {
      enquiryListStore.add({ slug: line.slug, name: line.name, quantity: Math.min(MAX_KG, kg) });
    }
  }

  function nudge(line: Line, delta: number) {
    const current = Number(line.quantity) || 0;
    const next = Math.min(MAX_KG, Math.max(1, Math.round(current) + delta));
    setQuantity(line, String(next));
  }

  function removeLine(line: Line) {
    setLines((previous) => previous.filter((l) => l.key !== line.key));
    if (line.slug) enquiryListStore.remove(line.slug);
    addRef.current?.focus();
  }

  function addIngredient() {
    const typed = adding.trim();
    if (!typed) return;
    const match = byName.get(typed.toLowerCase());
    setAdding("");
    if (match) {
      if (lines.some((line) => line.slug === match.slug)) return;
      setLines((previous) => [...previous, fromCatalogue(match)]);
      enquiryListStore.add({ slug: match.slug, name: match.name, quantity: 1 });
    } else {
      if (lines.some((line) => line.name.toLowerCase() === typed.toLowerCase())) return;
      setLines((previous) => [
        ...previous,
        { key: lineKey(), name: typed, quantity: "1", spec: "" },
      ]);
    }
    setFieldErrors((previous) => {
      const next = { ...previous };
      delete next.lines;
      return next;
    });
  }

  const total = lines.reduce((sum, line) => sum + (Number(line.quantity) || 0), 0);

  // ---- Validation and steps ------------------------------------------------------------------

  function buildPayload() {
    if (!submissionId.current) submissionId.current = newSubmissionId();
    const payloadLines: LineInput[] = lines.map((line) => {
      const quantity = line.quantity.trim() === "" ? undefined : Number(line.quantity);
      return {
        productSlug: line.slug,
        name: line.name,
        specification: line.spec.trim() || undefined,
        quantity,
        unit: quantity !== undefined ? "kg" : undefined,
      };
    });
    return {
      submissionId: submissionId.current,
      contact: { ...contact, phone: withDialCode(contact.phone) ?? "" },
      fields: { ...fields, consent: consent ? consentText : "" },
      lines: payloadLines,
      sourcePath: window.location.pathname,
      [HONEYPOT_FIELD]: honeypot,
    };
  }

  function validate(): FieldErrors {
    const check = buildEnquirySchema(kind, { hasProduct: false }).safeParse(buildPayload());
    return check.success ? {} : issuesToFieldErrors(check.error.issues);
  }

  function goTo(next: number) {
    setStep(next);
    window.scrollTo({ top: 0 });
    requestAnimationFrame(() => headings.current[next]?.focus());
  }

  /** Phones: checks this step before moving on. */
  function continueFrom(current: number) {
    const errors = Object.fromEntries(
      Object.entries(validate()).filter(([key]) => stepOf(key) === current),
    );
    setFieldErrors(errors);
    if (Object.keys(errors).length) {
      focusFirstInvalid(formRef.current);
      return;
    }
    goTo(current + 1);
  }

  /** Shows every problem, on the step of the first one on phones, and focuses it. */
  function showErrors(errors: FieldErrors) {
    setFieldErrors(errors);
    const first = Math.min(...Object.keys(errors).map(stepOf));
    if (isPhone() && Number.isFinite(first)) setStep(first);
    focusFirstInvalid(formRef.current);
  }

  async function onSubmit(event: FormEvent) {
    event.preventDefault();
    const errors = validate();
    if (Object.keys(errors).length) {
      showErrors(errors);
      return;
    }
    const result = await submit(buildPayload());
    if (result?.ok) {
      enquiryListStore.clear();
    } else if (result && !result.ok && result.fieldErrors) {
      showErrors(result.fieldErrors);
    }
  }

  if (status === "success") return <QuoteDone reference={reference} headingRef={doneRef} />;

  const lineError = (index: number, name: string) => fieldErrors[`lines.${index}.${name}`];
  const sectionClass = (index: number) =>
    cn(
      "md:rounded-[22px] md:border md:border-line md:bg-canvas md:p-6 md:shadow-[0_18px_36px_-32px_rgb(32_75_138/0.5)] lg:p-7",
      step !== index && "max-md:hidden",
    );
  const sendButton = (
    <>
      {status === "submitting" ? (
        <LoaderCircle className="size-5 animate-spin" aria-hidden="true" />
      ) : null}
      {status === "uncertain" ? "Send again" : kind.submitLabel}
      {status !== "submitting" && <Icon name="arrow-right" strokeWidth={2} className="size-4" />}
    </>
  );

  return (
    <>
      <div className="max-md:sr-only">{hero}</div>
      <Container size="wide" className="pt-4 pb-4 md:pt-9 md:pb-6">
        <form
          ref={formRef}
          id={id}
          onSubmit={onSubmit}
          noValidate
          aria-describedby={`${id}-problems`}
          className="relative grid items-start gap-5 lg:grid-cols-[minmax(0,1fr)_320px] lg:gap-8 xl:grid-cols-[minmax(0,1fr)_380px] xl:gap-10"
        >
          <p id={`${id}-problems`} className="sr-only" role="status">
            {errorCount > 0 &&
              `${errorCount} ${errorCount === 1 ? "field needs" : "fields need"} your attention.`}
          </p>

          <div className="flex flex-col gap-5">
            {/* Phones: progress through the three steps. */}
            <div className="md:hidden">
              <div className="flex h-6 items-center justify-between text-[13px] font-semibold text-ink-subtle">
                {step > 0 ? (
                  <button
                    type="button"
                    onClick={() => goTo(step - 1)}
                    className="-ml-1 inline-flex min-h-6 items-center gap-1 px-1 hover:text-primary"
                  >
                    <span aria-hidden="true">←</span> Back
                  </button>
                ) : (
                  <span />
                )}
                <span>Step {step + 1} of 3</span>
              </div>
              <div className="mt-2.5 flex gap-1.5" aria-hidden="true">
                {[0, 1, 2].map((index) => (
                  <span
                    key={index}
                    className={cn("h-1 flex-1 rounded", index <= step ? "bg-accent" : "bg-line")}
                  />
                ))}
              </div>
            </div>

            {/* 1 · Ingredients */}
            <section aria-labelledby={`${id}-s1`} className={sectionClass(0)}>
              <SectionHeading
                number={1}
                id={`${id}-s1`}
                ref={(el) => {
                  headings.current[0] = el;
                }}
                title={copy.steps.ingredients.title}
                intro={
                  <>
                    <span className="max-md:hidden">{copy.steps.ingredients.intro}</span>
                    <span className="md:hidden">{copy.steps.ingredients.introMobile}</span>
                  </>
                }
              />
              <datalist id={`${id}-catalogue`}>
                {catalogue.map((item) => (
                  <option key={item.slug} value={item.name} />
                ))}
              </datalist>

              {lines.length > 0 ? (
                <div className="mt-2.5 md:mt-5 md:overflow-hidden md:rounded-2xl md:border md:border-line">
                  <div
                    aria-hidden="true"
                    className="grid grid-cols-[1.5fr_1fr_1.3fr_34px] gap-3.5 bg-surface px-[18px] py-[11px] text-[11.5px] font-bold tracking-[0.12em] text-ink-subtle uppercase max-md:hidden"
                  >
                    <span>Ingredient</span>
                    <span>Quantity</span>
                    <span>Grade / spec</span>
                    <span />
                  </div>
                  <ul>
                    {lines.map((line, index) => (
                      <li
                        key={line.key}
                        className="grid grid-cols-[minmax(0,1fr)_auto] gap-x-2.5 gap-y-2.5 border-t border-hairline py-3.5 first:border-t-0 md:grid-cols-[1.5fr_1fr_1.3fr_34px] md:items-center md:gap-3.5 md:px-[18px] md:first:border-t-0"
                      >
                        <div className="min-w-0 md:order-1">
                          <p className="font-display text-[15.5px] leading-snug font-bold text-primary">
                            {line.name}
                          </p>
                          <p className="text-[13px] text-ink-muted italic">
                            {line.slug
                              ? line.detail
                              : "Not in the catalogue. We’ll check availability."}
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => removeLine(line)}
                          aria-label={`Remove ${line.name}`}
                          className="inline-flex size-[34px] items-center justify-center self-start rounded-[10px] border border-line bg-canvas text-ink-subtle transition-colors hover:border-[#f3c1c1] hover:bg-danger-soft hover:text-danger md:order-4 md:self-center"
                        >
                          <Icon name="close" strokeWidth={2} className="size-3.5" />
                        </button>
                        <div className="col-span-2 flex gap-2.5 md:contents">
                          <div className="md:order-2">
                            <div
                              className={cn(
                                "inline-flex h-10 items-center gap-1.5 rounded-[10px] border bg-canvas px-1 focus-within:border-teal",
                                lineError(index, "quantity") ? "border-danger" : "border-divider",
                              )}
                            >
                              <button
                                type="button"
                                onClick={() => nudge(line, -1)}
                                disabled={(Number(line.quantity) || 0) <= 1}
                                aria-label={`Decrease quantity of ${line.name}`}
                                className="flex size-[30px] items-center justify-center rounded-lg bg-frost text-base font-bold text-primary hover:bg-ice disabled:opacity-40"
                              >
                                −
                              </button>
                              <span className="flex min-w-11 items-baseline justify-center gap-1 text-[14.5px] font-bold text-primary">
                                <input
                                  type="number"
                                  inputMode="decimal"
                                  min={1}
                                  max={MAX_KG}
                                  step="any"
                                  value={line.quantity}
                                  onChange={(event) => setQuantity(line, event.target.value)}
                                  aria-label={`Quantity of ${line.name}, in kilograms`}
                                  aria-invalid={lineError(index, "quantity") ? true : undefined}
                                  aria-describedby={
                                    lineError(index, "quantity")
                                      ? `${id}-q${index}-error`
                                      : undefined
                                  }
                                  style={{ width: `${Math.max(1, line.quantity.length) + 0.5}ch` }}
                                  className="[appearance:textfield] bg-transparent text-right tabular-nums outline-none [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none"
                                />
                                <span className="font-medium text-ink-subtle">kg</span>
                              </span>
                              <button
                                type="button"
                                onClick={() => nudge(line, 1)}
                                aria-label={`Increase quantity of ${line.name}`}
                                className="flex size-[30px] items-center justify-center rounded-lg bg-frost text-base font-bold text-primary hover:bg-ice"
                              >
                                +
                              </button>
                            </div>
                          </div>
                          <div className="flex h-10 min-w-0 flex-1 items-center rounded-[10px] border border-divider bg-canvas px-3 focus-within:border-teal md:order-3">
                            <input
                              value={line.spec}
                              maxLength={200}
                              onChange={(event) =>
                                updateLine(line.key, { spec: event.target.value })
                              }
                              placeholder="Grade / spec (optional)"
                              aria-label={`Grade or specification of ${line.name} (optional)`}
                              className="min-w-0 flex-1 bg-transparent text-sm text-ink outline-none placeholder:text-ink-subtle"
                            />
                          </div>
                        </div>
                        {(lineError(index, "quantity") || fieldErrors[`lines.${index}`]) && (
                          <div className="col-span-2 md:order-5 md:col-span-4 [&>p]:mt-0">
                            <FieldError
                              id={`${id}-q${index}-error`}
                              message={
                                lineError(index, "quantity") ?? fieldErrors[`lines.${index}`]
                              }
                            />
                          </div>
                        )}
                      </li>
                    ))}
                  </ul>
                </div>
              ) : (
                <p className="mt-4 rounded-2xl bg-surface p-4 text-sm text-ink-muted">
                  {copy.steps.ingredients.empty}{" "}
                  <Link href={CATALOGUE_PATH} className="font-semibold text-teal-text underline">
                    {copy.steps.ingredients.emptyLink}
                  </Link>
                  .
                </p>
              )}

              <div className="mt-2 md:mt-3.5">
                <div
                  className={cn(
                    "flex h-[50px] items-center gap-2.5 rounded-xl border-[1.5px] border-dashed bg-canvas pr-1.5 pl-3.5 focus-within:border-solid focus-within:border-teal",
                    fieldErrors.lines ? "border-danger" : "border-rail",
                  )}
                >
                  <Icon name="plus" strokeWidth={2} className="size-4 shrink-0 text-teal" />
                  <input
                    ref={addRef}
                    id={`${id}-add`}
                    value={adding}
                    list={`${id}-catalogue`}
                    maxLength={160}
                    onChange={(event) => setAdding(event.target.value)}
                    onKeyDown={(event) => {
                      if (event.key === "Enter") {
                        event.preventDefault();
                        addIngredient();
                      }
                    }}
                    placeholder={
                      wide ? copy.steps.ingredients.addLabel : copy.steps.ingredients.addLabelMobile
                    }
                    aria-label={copy.steps.ingredients.addLabel}
                    aria-invalid={fieldErrors.lines ? true : undefined}
                    aria-describedby={`${id}-add-hint${fieldErrors.lines ? ` ${id}-add-error` : ""}`}
                    className="min-w-0 flex-1 bg-transparent text-[15px] text-ink outline-none placeholder:text-ink-subtle"
                  />
                  {adding.trim() && (
                    <button
                      type="button"
                      onClick={addIngredient}
                      className="h-9 rounded-[10px] bg-primary px-4 text-sm font-bold text-white hover:bg-primary-hover"
                    >
                      Add
                    </button>
                  )}
                </div>
                <FieldError id={`${id}-add-error`} message={fieldErrors.lines} />
                <p
                  id={`${id}-add-hint`}
                  className="mt-2 text-[13px] font-medium text-ink-subtle max-md:sr-only"
                >
                  {copy.steps.ingredients.addHint}
                </p>
              </div>
            </section>

            {/* 2 · Requirement */}
            <section aria-labelledby={`${id}-s2`} className={sectionClass(1)}>
              <SectionHeading
                number={2}
                id={`${id}-s2`}
                ref={(el) => {
                  headings.current[1] = el;
                }}
                title={copy.steps.requirement.title}
              />
              <fieldset
                className="mt-4 md:mt-5"
                aria-invalid={fieldErrors["fields.need"] ? true : undefined}
                aria-describedby={fieldErrors["fields.need"] ? `${id}-need-error` : undefined}
              >
                <Label as="legend" required>
                  {field("need").label}
                </Label>
                <div className="grid gap-2.5 md:grid-cols-3">
                  {optionsOf("need").map((option) => (
                    <label key={option} className="group relative cursor-pointer">
                      <input
                        type="radio"
                        name={`${id}-need`}
                        value={option}
                        checked={fields.need === option}
                        onChange={() => setField("need", option)}
                        required
                        className="peer absolute size-px opacity-0"
                      />
                      <span className="flex h-full gap-2.5 rounded-[14px] border-[1.5px] border-divider bg-canvas p-3.5 transition-colors group-hover:border-cyan-edge peer-checked:border-accent peer-checked:bg-[#f2fafc] peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-accent-strong max-md:py-4">
                        <span className="mt-px size-[18px] shrink-0 rounded-full border-[1.5px] border-rail bg-canvas group-has-[:checked]:border-accent group-has-[:checked]:bg-accent group-has-[:checked]:shadow-[inset_0_0_0_3px_#fff]" />
                        <span>
                          <span className="block font-display text-[14.5px] font-bold text-primary max-md:text-base">
                            {option}
                          </span>
                          <span className="text-[13px] text-ink-subtle max-md:text-sm">
                            {copy.needDescriptions[option]}
                          </span>
                        </span>
                      </span>
                    </label>
                  ))}
                </div>
                <FieldError id={`${id}-need-error`} message={fieldErrors["fields.need"]} />
              </fieldset>
              <div className="mt-3.5 grid gap-3.5 md:mt-[18px] md:grid-cols-2 md:gap-4">
                <SelectField
                  id={`${id}-industry`}
                  label={field("industry").label}
                  required
                  options={optionsOf("industry")}
                  placeholder={field("industry").placeholder}
                  value={fields.industry}
                  onChange={(event) => setField("industry", event.target.value)}
                  error={fieldErrors["fields.industry"]}
                />
                <SelectField
                  id={`${id}-timeline`}
                  label={field("timeline").label}
                  required
                  options={optionsOf("timeline")}
                  placeholder={field("timeline").placeholder}
                  value={fields.timeline}
                  onChange={(event) => setField("timeline", event.target.value)}
                  error={fieldErrors["fields.timeline"]}
                />
                <TextField
                  id={`${id}-application`}
                  className="md:col-span-2"
                  label={field("application").label}
                  optional
                  placeholder={field("application").placeholder}
                  maxLength={200}
                  value={fields.application}
                  onChange={(event) => setField("application", event.target.value)}
                  error={fieldErrors["fields.application"]}
                />
              </div>
            </section>

            {/* 3 · Details */}
            <section aria-labelledby={`${id}-s3`} className={sectionClass(2)}>
              <SectionHeading
                number={3}
                id={`${id}-s3`}
                ref={(el) => {
                  headings.current[2] = el;
                }}
                title={copy.steps.details.title}
              />
              <div className="mt-4 grid gap-3.5 md:mt-5 md:grid-cols-2 md:gap-4">
                <TextField
                  id={`${id}-name`}
                  label="Full name"
                  required
                  autoComplete="name"
                  placeholder="Your name"
                  maxLength={200}
                  value={contact.name}
                  onChange={(event) => setContactField("name", event.target.value)}
                  error={fieldErrors["contact.name"]}
                />
                <TextField
                  id={`${id}-company`}
                  label="Company"
                  required
                  autoComplete="organization"
                  placeholder="Company or brand name"
                  maxLength={200}
                  value={contact.organisation}
                  onChange={(event) => setContactField("organisation", event.target.value)}
                  error={fieldErrors["contact.organisation"]}
                />
                <TextField
                  id={`${id}-email`}
                  label="Work email"
                  required
                  type="email"
                  autoComplete="email"
                  placeholder="name@company.com"
                  maxLength={200}
                  value={contact.email}
                  onChange={(event) => setContactField("email", event.target.value)}
                  error={fieldErrors["contact.email"]}
                />
                <TextField
                  id={`${id}-phone`}
                  label="Phone"
                  required
                  dialCode
                  type="tel"
                  autoComplete="tel-national"
                  placeholder="98765 43210"
                  maxLength={20}
                  value={contact.phone}
                  onChange={(event) => setContactField("phone", event.target.value)}
                  error={fieldErrors["contact.phone"]}
                />
                <TextField
                  id={`${id}-city`}
                  label={field("deliveryLocation").label}
                  required
                  autoComplete="address-level2"
                  placeholder={field("deliveryLocation").placeholder}
                  maxLength={200}
                  value={fields.deliveryLocation}
                  onChange={(event) => setField("deliveryLocation", event.target.value)}
                  error={fieldErrors["fields.deliveryLocation"]}
                />
                {/* Optional extras, left out of the shorter phone form. */}
                <TextField
                  id={`${id}-gstin`}
                  className="max-md:hidden"
                  label={field("gstin").label}
                  optional
                  placeholder={field("gstin").placeholder}
                  maxLength={15}
                  value={fields.gstin}
                  onChange={(event) => setField("gstin", event.target.value.toUpperCase())}
                  error={fieldErrors["fields.gstin"]}
                />
                <TextAreaField
                  id={`${id}-message`}
                  className="max-md:hidden md:col-span-2"
                  label={field("message").label}
                  optional
                  rows={3}
                  maxLength={2000}
                  placeholder={field("message").placeholder}
                  value={fields.message}
                  onChange={(event) => setField("message", event.target.value)}
                  error={fieldErrors["fields.message"]}
                />
              </div>
              <ConsentField
                id={`${id}-consent`}
                className="mt-4 md:mt-[18px]"
                text={consentText}
                checked={consent}
                onChange={setConsent}
                error={fieldErrors["fields.consent"]}
              />
              <HoneypotField value={honeypot} onChange={setHoneypot} />
              <div className="mt-4 space-y-4 empty:hidden">
                <SubmissionAlert status={status} message={message} fieldErrors={fieldErrors} />
              </div>
              <div className="mt-5 flex items-center justify-between gap-4 max-md:hidden">
                <PrivacyNote>{copy.privacyNote}</PrivacyNote>
                <button
                  type="submit"
                  disabled={status === "submitting"}
                  className="inline-flex h-[54px] shrink-0 items-center gap-2 rounded-full bg-primary px-[30px] text-base font-bold text-white transition-colors hover:bg-primary-hover disabled:opacity-70"
                >
                  {sendButton}
                </button>
              </div>
            </section>

            {/* Phones: one button at the end of each step. */}
            <div className="-mx-5 mt-1 border-t border-[#e8edf4] px-5 pt-3.5 md:hidden">
              {step < 2 ? (
                <button
                  type="button"
                  onClick={() => continueFrom(step)}
                  className="flex h-[52px] w-full items-center justify-center gap-2 rounded-[14px] bg-primary text-[15.5px] font-bold text-white hover:bg-primary-hover"
                >
                  Continue <Icon name="arrow-right" strokeWidth={2} className="size-4" />
                </button>
              ) : (
                <button
                  type="submit"
                  disabled={status === "submitting"}
                  className="flex h-[52px] w-full items-center justify-center gap-2 rounded-[14px] bg-primary text-[15.5px] font-bold text-white hover:bg-primary-hover disabled:opacity-70"
                >
                  {sendButton}
                </button>
              )}
            </div>
          </div>

          <QuoteAside count={lines.length} total={total} />
        </form>
      </Container>
    </>
  );
}

function SectionHeading({
  number,
  id,
  ref,
  title,
  intro,
}: {
  number: number;
  id: string;
  ref: (element: HTMLHeadingElement | null) => void;
  title: string;
  intro?: ReactNode;
}) {
  return (
    <div className="md:flex md:items-center md:gap-3">
      <span
        aria-hidden="true"
        className="inline-flex size-8 shrink-0 items-center justify-center rounded-full bg-primary font-display text-sm font-bold text-white max-md:hidden"
      >
        {number}
      </span>
      <div>
        <h2
          id={id}
          ref={ref}
          tabIndex={-1}
          className="text-2xl leading-tight font-bold text-primary outline-none md:text-[21px]"
        >
          {title}
        </h2>
        {intro && <p className="mt-1.5 text-sm text-ink-subtle md:mt-0">{intro}</p>}
      </div>
    </div>
  );
}

function NextSteps({ className }: { className?: string }) {
  return (
    <ol className={className}>
      {nextSteps.map((item, index) => (
        <li key={item.title} className="flex gap-3 py-2.5">
          <span
            aria-hidden="true"
            className="inline-flex size-[26px] shrink-0 items-center justify-center rounded-full bg-ice font-display text-[12.5px] font-bold text-teal-text"
          >
            {index + 1}
          </span>
          <span>
            <span className="block font-display text-[14.5px] font-bold text-primary">
              {item.title}
            </span>
            <span className="text-[13.5px] leading-normal text-ink-muted">{item.body}</span>
          </span>
        </li>
      ))}
    </ol>
  );
}

/** The summary (the enquiry list as it stands) and a phone number; not on phones. */
function QuoteAside({ count, total }: { count: number; total: number }) {
  const { contact } = company;
  return (
    <aside
      aria-label={copy.summary.title}
      className="flex flex-col gap-4 max-md:hidden lg:sticky lg:top-24"
    >
      <div className="rounded-[22px] border border-line bg-canvas p-6 shadow-[0_30px_60px_-36px_rgb(12_30_60/0.45)]">
        <h2 className="text-lg font-bold text-primary">{copy.summary.title}</h2>
        <dl className="mt-3.5 grid grid-cols-2 gap-2.5">
          <div className="flex flex-col-reverse rounded-[14px] bg-surface p-3.5">
            <dt className="text-[13px] text-ink-subtle">{copy.summary.ingredients}</dt>
            <dd className="font-display text-2xl font-bold text-primary tabular-nums">{count}</dd>
          </div>
          <div className="flex flex-col-reverse rounded-[14px] bg-surface p-3.5">
            <dt className="text-[13px] text-ink-subtle">{copy.summary.total}</dt>
            <dd className="font-display text-2xl font-bold text-primary tabular-nums">
              {kgFormat.format(total)} kg
            </dd>
          </div>
        </dl>
        <h3 className="mt-[18px] font-sans text-[11.5px] font-bold tracking-[0.14em] text-ink-subtle uppercase">
          {copy.summary.nextTitle}
        </h3>
        <NextSteps className="mt-1.5" />
      </div>
      <div className="relative overflow-hidden rounded-[22px] bg-surface p-[22px]">
        <Topo name="faq-card" className="opacity-70" />
        <div className="relative">
          <h2 className="text-base font-bold text-primary">{copy.talk.title}</h2>
          <div className="mt-3 flex flex-col items-start gap-2.5 text-[15px] font-semibold text-primary">
            <a
              href={telLink(contact.phone)}
              className="inline-flex items-center gap-2.5 hover:text-teal-text"
            >
              <Icon name="phone" className="size-4 text-teal" />
              {contact.phone}
            </a>
            <a
              href={`mailto:${contact.email}`}
              className="inline-flex items-center gap-2.5 hover:text-teal-text"
            >
              <Icon name="mail" className="size-4 text-teal" />
              {contact.email}
            </a>
          </div>
        </div>
      </div>
    </aside>
  );
}

/** Thank-you screen, in place of the page once the enquiry is registered. */
function QuoteDone({
  reference,
  headingRef,
}: {
  reference?: string;
  headingRef: Ref<HTMLHeadingElement>;
}) {
  const done = copy.done;
  return (
    <Container size="wide" className="pt-5 pb-4 md:pt-10 md:pb-8">
      <section
        aria-labelledby="enquiry-done"
        className="on-navy relative mx-auto max-w-[760px] overflow-hidden rounded-[28px] bg-navy-panel px-[22px] py-8 text-center text-white md:rounded-[40px] md:bg-[linear-gradient(180deg,#204b8a_0%,#1c5f98_52%,#21a8c1_100%)] md:px-16 md:py-14"
      >
        <div aria-hidden="true" className="absolute inset-0 md:hidden">
          <Topo name="hero-panel" mobile="hero-panel-mobile" className="opacity-10" />
          <div className="absolute -top-[140px] -right-[140px] size-[360px] rounded-full bg-cyan-glow" />
        </div>
        <div className="relative">
          <Image
            src="/images/home/faq-contact.webp"
            alt={done.imageAlt}
            width={140}
            height={140}
            sizes="140px"
            className="mx-auto mb-[22px] size-[140px] rounded-[20px] object-cover object-[57%_50%] md:hidden"
          />
          <span
            aria-hidden="true"
            className="mx-auto flex size-[72px] items-center justify-center rounded-full bg-cyan-light shadow-[0_0_0_10px_rgb(33_168_193/0.15)] md:border md:border-white md:bg-primary"
          >
            <Icon name="check" strokeWidth={2.4} className="size-7 text-white" />
          </span>
          <h1
            id="enquiry-done"
            ref={headingRef}
            tabIndex={-1}
            className="mt-[22px] text-[28px] leading-[1.2] font-bold text-white outline-none md:text-[38px]"
          >
            {done.title}
          </h1>
          <p className="mx-auto mt-3 max-w-[520px] text-[15px] leading-[1.6] text-white/85 md:text-[16.5px]">
            {reference && (
              <>
                Reference <b className="font-bold text-white">{reference}</b>.{" "}
              </>
            )}
            {done.copySent} {done.reply}
          </p>
          <div className="on-white mx-auto mt-6 max-w-[460px] rounded-[18px] border border-line bg-canvas px-[18px] py-1.5 text-left">
            <NextSteps />
          </div>
          <div className="on-white mt-6 flex flex-col gap-2.5 md:flex-row md:justify-center">
            <Link
              href={CATALOGUE_PATH}
              className="inline-flex h-[50px] items-center justify-center gap-2 rounded-[14px] bg-canvas px-6 text-[15px] font-bold text-primary hover:bg-ice md:rounded-full"
            >
              {done.browse} <Icon name="arrow-right" strokeWidth={2} className="size-4" />
            </Link>
            <Link
              href="/blogs"
              className="inline-flex h-[50px] items-center justify-center rounded-[14px] border-[1.5px] border-line-strong bg-canvas px-6 text-[15px] font-semibold text-primary hover:bg-ice md:rounded-full"
            >
              {done.articles}
            </Link>
          </div>
        </div>
      </section>
    </Container>
  );
}
