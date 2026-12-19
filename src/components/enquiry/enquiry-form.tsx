"use client";

import { microcopy } from "@content/microcopy";
import { CircleAlert, CircleCheck, LoaderCircle, RotateCcw, Send } from "lucide-react";
import Link from "next/link";
import { useId, useMemo, useRef, useState } from "react";
import { FallbackContact } from "@/components/forms/fallback-contact";
import { FormFields, HoneypotField, type FormValues } from "@/components/forms/form-fields";
import { useSubmission } from "@/components/forms/use-submission";
import { Button } from "@/components/ui/button";
import { controlStyles } from "@/components/ui/form-controls";
import {
  contactFields,
  enquiryKinds,
  HONEYPOT_FIELD,
  type EnquiryKindId,
} from "@/config/enquiries";
import { quantityConfig } from "@/config/quantities";
import type { ProductSummary } from "@/lib/catalog/view-models";
import { buildEnquirySchema, fieldsFor, type LineInput } from "@/lib/enquiry/schema";
import { issuesToFieldErrors } from "@/lib/forms/fields";
import { emptyLine, isBlankLine, newSubmissionId, toLineInput, type LineState } from "./line-state";
import { LinesEditor } from "./lines-editor";

const sectionTitle = "text-ink text-base font-semibold";

/**
 * One form for every enquiry family. Sections follow the Blueprint's Find → Select → Specify →
 * Enquire: the requirement first, then details, then contact. Success is shown only after the
 * server confirms registration and returns a reference.
 */
export function EnquiryForm({
  kind: kindId,
  product,
  initialFields,
  initialLines,
  catalogue,
  onSuccess,
}: {
  kind: EnquiryKindId;
  product?: ProductSummary;
  initialFields?: FormValues;
  initialLines?: LineState[];
  /** Catalogue names offered as suggestions in multiple-requirement rows. */
  catalogue?: { slug: string; name: string }[];
  /** Called once the enquiry is registered. */
  onSuccess?: () => void;
}) {
  const kind = enquiryKinds[kindId];
  const idPrefix = `${kind.id}-${useId().replace(/:/g, "")}`;
  const hasProduct = !!product;
  const fields = fieldsFor(kind, hasProduct);

  // Created on first submit and reused for retries, so resubmitting never duplicates an enquiry.
  const submissionId = useRef("");
  const [contact, setContact] = useState<FormValues>({});
  const [values, setValues] = useState<FormValues>(initialFields ?? {});
  const [grade, setGrade] = useState(
    product?.optionValues?.length === 1 ? product.optionValues[0]! : "",
  );
  const [quantity, setQuantity] = useState("");
  const [unit, setUnit] = useState(quantityConfig.defaultUnit);
  const [packaging, setPackaging] = useState("");
  const [lines, setLines] = useState<LineState[]>(
    initialLines?.length ? initialLines : [emptyLine()],
  );
  const [pasted, setPasted] = useState("");
  const [honeypot, setHoneypot] = useState("");
  const { status, message, fieldErrors, setFieldErrors, reference, submit, reset } = useSubmission(
    `/api/enquiries/${kind.id}`,
  );

  const slugByName = useMemo(
    () => new Map((catalogue ?? []).map((item) => [item.name.toLowerCase(), item.slug])),
    [catalogue],
  );

  function buildPayload() {
    let payloadLines: LineInput[] = [];
    if (kind.lines === "product" && product) {
      const amount = quantity.trim() === "" ? undefined : Number(quantity);
      payloadLines = [
        {
          productSlug: product.slug,
          grade: grade || undefined,
          quantity: amount,
          unit: amount !== undefined ? unit : undefined,
          packaging: packaging.trim() || undefined,
        },
      ];
    } else if (kind.lines === "multiple") {
      payloadLines = lines
        .filter((line) => !isBlankLine(line))
        .map((line) => toLineInput(line, slugByName));
    }
    const kindValues = Object.fromEntries(
      fields.map((field) => [field.name, values[field.name] ?? ""]),
    );
    if (!submissionId.current) submissionId.current = newSubmissionId();
    return {
      submissionId: submissionId.current,
      contact,
      fields: kindValues,
      product: product ? { slug: product.slug, grade: grade || undefined } : undefined,
      lines: payloadLines,
      pasted: kind.lines === "multiple" ? pasted.trim() || undefined : undefined,
      sourcePath: typeof window !== "undefined" ? window.location.pathname : undefined,
      [HONEYPOT_FIELD]: honeypot,
    };
  }

  async function onSubmit(event: React.FormEvent) {
    event.preventDefault();
    const payload = buildPayload();
    const check = buildEnquirySchema(kind, { hasProduct }).safeParse(payload);
    if (!check.success) {
      setFieldErrors(issuesToFieldErrors(check.error.issues));
      requestAnimationFrame(() =>
        document.querySelector<HTMLElement>(`#${idPrefix} [aria-invalid='true']`)?.focus(),
      );
      return;
    }
    const result = await submit(payload);
    if (result?.ok) onSuccess?.();
  }

  function startAnother() {
    reset();
    submissionId.current = "";
    setValues(initialFields ?? {});
    setQuantity("");
    setPackaging("");
    setLines([emptyLine()]);
    setPasted("");
  }

  if (status === "success") {
    return (
      <div className="rounded-card border border-success/30 bg-success-soft p-6" role="status">
        <CircleCheck className="size-8 text-success" aria-hidden="true" />
        <h3 className="mt-3 text-lg font-semibold text-ink">{microcopy.successTitle}</h3>
        {reference && (
          <p className="mt-2 text-sm text-ink-muted">
            Reference <span className="font-mono font-semibold text-ink">{reference}</span>
          </p>
        )}
        <p className="mt-2 text-sm leading-relaxed text-ink-muted">{kind.successBody}</p>
        <button
          type="button"
          onClick={startAnother}
          className="mt-4 inline-flex items-center gap-1.5 text-sm font-semibold text-primary hover:underline"
        >
          <RotateCcw className="size-4" aria-hidden="true" /> Submit another enquiry
        </button>
      </div>
    );
  }

  const productLineError = (field: string) => fieldErrors[`lines.0.${field}`];

  return (
    <form id={idPrefix} onSubmit={onSubmit} noValidate className="@container relative space-y-7">
      {kind.lines === "product" && product && (
        <section className="space-y-4" aria-label="Your requirement">
          {product.optionValues && product.optionValues.length > 0 && (
            <div>
              <label
                htmlFor={`${idPrefix}-grade`}
                className="mb-1.5 block text-sm font-medium text-ink"
              >
                {product.optionLabel ?? "Grade"}
              </label>
              <select
                id={`${idPrefix}-grade`}
                value={grade}
                onChange={(e) => setGrade(e.target.value)}
                className={controlStyles(!!fieldErrors["product.grade"], "h-11 w-full")}
              >
                <option value="">To be confirmed</option>
                {product.optionValues.map((value) => (
                  <option key={value} value={value}>
                    {value}
                  </option>
                ))}
              </select>
            </div>
          )}
          <div>
            <label
              htmlFor={`${idPrefix}-qty`}
              className="mb-1.5 block text-sm font-medium text-ink"
            >
              Required quantity <span className="font-normal text-ink-subtle">(optional)</span>
            </label>
            <div className="flex">
              <input
                id={`${idPrefix}-qty`}
                type="number"
                inputMode="decimal"
                min={0}
                value={quantity}
                onChange={(e) => setQuantity(e.target.value)}
                aria-invalid={productLineError("quantity") ? true : undefined}
                aria-describedby={`${idPrefix}-qty-help`}
                className={controlStyles(
                  !!productLineError("quantity"),
                  "h-11 min-w-0 flex-1 rounded-r-none tabular-nums",
                )}
              />
              <select
                aria-label="Unit"
                value={unit}
                onChange={(e) => setUnit(e.target.value)}
                className={controlStyles(false, "h-11 w-24 rounded-l-none border-l-0")}
              >
                {quantityConfig.units.map((u) => (
                  <option key={u.id} value={u.id}>
                    {u.label}
                  </option>
                ))}
              </select>
            </div>
            <p
              id={`${idPrefix}-qty-help`}
              className={
                productLineError("quantity")
                  ? "mt-1.5 text-sm text-danger"
                  : "mt-1.5 text-xs text-ink-subtle"
              }
            >
              {productLineError("quantity") ?? microcopy.quantityHelp}
            </p>
          </div>
          <div>
            <label
              htmlFor={`${idPrefix}-pack`}
              className="mb-1.5 block text-sm font-medium text-ink"
            >
              Preferred pack size <span className="font-normal text-ink-subtle">(optional)</span>
            </label>
            <input
              id={`${idPrefix}-pack`}
              value={packaging}
              maxLength={160}
              onChange={(e) => setPackaging(e.target.value)}
              placeholder="e.g. 5 × 1 kg"
              className={controlStyles(false, "h-11 w-full")}
            />
            <p className="mt-1.5 text-xs text-ink-subtle">{microcopy.packagingHelp}</p>
          </div>
        </section>
      )}

      {kind.lines === "multiple" && (
        <section aria-label="Your requirements">
          {catalogue && (
            <datalist id={`${idPrefix}-catalogue`}>
              {catalogue.map((item) => (
                <option key={item.slug} value={item.name} />
              ))}
            </datalist>
          )}
          <LinesEditor
            idPrefix={idPrefix}
            lines={lines}
            onChange={setLines}
            pasted={pasted}
            onPastedChange={setPasted}
            errors={fieldErrors}
            suggestionsId={catalogue ? `${idPrefix}-catalogue` : undefined}
          />
        </section>
      )}

      {fields.length > 0 && (
        <section className="space-y-4">
          {kind.lines !== "none" && <h3 className={sectionTitle}>Details</h3>}
          <FormFields
            fields={fields}
            values={values}
            errors={fieldErrors}
            errorPrefix="fields."
            idPrefix={`${idPrefix}-f`}
            onChange={(name, value) => setValues((prev) => ({ ...prev, [name]: value }))}
          />
        </section>
      )}

      <section className="space-y-4">
        <div>
          <h3 className={sectionTitle}>Your contact details</h3>
          <p className="mt-0.5 text-xs text-ink-subtle">
            Your name and an email address or phone number are required.
          </p>
        </div>
        <FormFields
          fields={contactFields}
          values={contact}
          errors={fieldErrors}
          errorPrefix="contact."
          idPrefix={`${idPrefix}-c`}
          onChange={(name, value) => setContact((prev) => ({ ...prev, [name]: value }))}
        />
      </section>

      <HoneypotField value={honeypot} onChange={setHoneypot} />

      {status === "error" && message && (
        <p className="flex gap-2 rounded-lg bg-danger-soft p-3 text-sm text-danger" role="alert">
          <CircleAlert className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
          <span>
            {message}
            {!Object.keys(fieldErrors).length && <FallbackContact />}
          </span>
        </p>
      )}
      {status === "uncertain" && (
        <div className="flex gap-2 rounded-lg bg-surface-strong p-3 text-sm text-ink" role="alert">
          <CircleAlert className="mt-0.5 size-4 shrink-0 text-primary" aria-hidden="true" />
          <span>
            <strong className="block">{microcopy.uncertainTitle}</strong>
            {microcopy.uncertainBody}
          </span>
        </div>
      )}

      <div className="space-y-3">
        <Button
          type="submit"
          size="lg"
          className="w-full @md:w-auto"
          disabled={status === "submitting"}
        >
          {status === "submitting" ? (
            <LoaderCircle className="size-5 animate-spin" aria-hidden="true" />
          ) : (
            <Send className="size-5" aria-hidden="true" />
          )}
          {status === "uncertain" ? "Submit again" : kind.submitLabel}
        </Button>
        <p className="text-xs text-ink-subtle">
          There is no obligation. Your details are used only to respond to this enquiry. See our{" "}
          <Link href="/privacy" className="underline">
            privacy policy
          </Link>
          .
        </p>
      </div>
    </form>
  );
}
