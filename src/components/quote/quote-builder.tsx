"use client";

import {
  ArrowRight,
  CircleAlert,
  CircleCheck,
  ClipboardList,
  LoaderCircle,
  Send,
} from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { FallbackContact } from "@/components/forms/fallback-contact";
import { FormFields, HoneypotField, type FormValues } from "@/components/forms/form-fields";
import { useSubmission } from "@/components/forms/use-submission";
import { Button, ButtonLink } from "@/components/ui/button";
import { HONEYPOT_FIELD, quoteFormFields } from "@/config/forms";
import { issuesToFieldErrors, type FieldErrors } from "@/lib/forms/fields";
import type { BasketItem } from "@/lib/quote/basket";
import { quoteCustomerSchema, type QuoteItemInput } from "@/lib/quote/schema";
import { validateQuantity } from "@/lib/quote/units";
import { pluralize } from "@/lib/utils";
import { CustomItemForm } from "./custom-item-form";
import { QuoteItemRow } from "./quote-item-row";
import { quoteList, useQuoteList } from "./quote-store";

const toPayload = (item: BasketItem): QuoteItemInput => ({
  productSlug: item.productSlug,
  customName: item.productSlug ? undefined : item.name,
  option: item.option,
  packaging: item.packaging,
  quantity: item.quantity,
  unit: item.unit,
});

/** Maps server errors like `items.2.quantity` back to the list line they belong to. */
function itemErrorsFromServer(errors: FieldErrors, snapshot: BasketItem[]): Record<string, string> {
  const result: Record<string, string> = {};
  for (const [key, message] of Object.entries(errors)) {
    const match = /^items\.(\d+)/.exec(key);
    const item = match ? snapshot[Number(match[1])] : undefined;
    if (item) result[item.id] ??= message;
  }
  return result;
}

function focusFirstError() {
  requestAnimationFrame(() => {
    const target = document.querySelector<HTMLElement>("[aria-invalid='true']");
    target?.focus();
    target?.scrollIntoView({ block: "center", behavior: "smooth" });
  });
}

/** The "Request a Quotation" page: editable requirements list plus customer details. */
export function QuoteBuilder() {
  const { items, ready } = useQuoteList();
  const [values, setValues] = useState<FormValues>({});
  const [honeypot, setHoneypot] = useState("");
  const [itemErrors, setItemErrors] = useState<Record<string, string>>({});
  const [sent, setSent] = useState<{ reference?: string; count: number; email?: string } | null>(
    null,
  );
  const { status, message, fieldErrors, setFieldErrors, submit } =
    useSubmission("/api/quote-requests");

  if (sent) return <QuoteSent {...sent} />;
  if (!ready)
    return (
      <div
        className="h-72 animate-pulse rounded-card bg-surface"
        aria-label="Loading requirements"
      />
    );

  async function onSubmit(event: React.FormEvent) {
    event.preventDefault();
    const snapshot = items;

    const localItemErrors: Record<string, string> = {};
    for (const item of snapshot) {
      const problem = validateQuantity(item.quantity, item.unit);
      if (problem) localItemErrors[item.id] = problem;
    }
    const customer = quoteCustomerSchema.safeParse(values);
    const customerErrors = customer.success
      ? {}
      : Object.fromEntries(
          Object.entries(issuesToFieldErrors(customer.error.issues)).map(([k, v]) => [
            `customer.${k}`,
            v,
          ]),
        );
    setItemErrors(localItemErrors);
    setFieldErrors(customerErrors);
    if (Object.keys(localItemErrors).length > 0 || Object.keys(customerErrors).length > 0) {
      focusFirstError();
      return;
    }

    const result = await submit({
      customer: values,
      items: snapshot.map(toPayload),
      [HONEYPOT_FIELD]: honeypot,
    });
    if (result.ok) {
      setSent({ reference: result.reference, count: snapshot.length, email: values.email });
      quoteList.clear();
      window.scrollTo({ top: 0, behavior: "smooth" });
    } else if (result.fieldErrors) {
      setItemErrors(itemErrorsFromServer(result.fieldErrors, snapshot));
      focusFirstError();
    }
  }

  if (items.length === 0) {
    return (
      <div className="space-y-6">
        <div className="rounded-card border border-line bg-surface px-6 py-12 text-center">
          <ClipboardList className="mx-auto size-10 text-primary" aria-hidden="true" />
          <h2 className="mt-4 text-xl font-bold text-ink">Your requirements list is empty</h2>
          <p className="mx-auto mt-2 max-w-md text-ink-muted">
            Explore the ingredient portfolio and select <strong>Add</strong> for each ingredient you
            need. Your requirements are collected here so you can request a single quotation.
          </p>
          <ButtonLink href="/products" className="mt-6">
            Explore Our Ingredients <ArrowRight className="size-4" aria-hidden="true" />
          </ButtonLink>
        </div>
        <CustomItemForm />
      </div>
    );
  }

  return (
    <form
      onSubmit={onSubmit}
      noValidate
      className="grid items-start gap-8 lg:grid-cols-[minmax(0,1fr)_26rem]"
    >
      <section aria-labelledby="quote-items-heading" className="space-y-4">
        <div className="flex items-center justify-between gap-4">
          <h2 id="quote-items-heading" className="text-lg font-bold text-ink">
            {pluralize(items.length, "ingredient")} in your requirements
          </h2>
          <button
            type="button"
            onClick={() => quoteList.clear()}
            className="text-sm font-medium text-ink-subtle hover:text-danger"
          >
            Clear all
          </button>
        </div>
        <ul className="space-y-3">
          {items.map((item) => (
            <QuoteItemRow key={item.id} item={item} error={itemErrors[item.id]} />
          ))}
        </ul>
        <div className="flex flex-wrap items-center justify-between gap-4 pt-1">
          <CustomItemForm />
          <Link href="/products" className="text-sm font-medium text-ink-muted hover:text-primary">
            + Add more ingredients
          </Link>
        </div>
      </section>

      <section
        aria-labelledby="quote-details-heading"
        className="relative rounded-card border border-line bg-canvas p-5 shadow-card sm:p-6 lg:sticky lg:top-24"
      >
        <h2 id="quote-details-heading" className="text-lg font-bold text-ink">
          Your details
        </h2>
        <p className="mt-1 mb-5 text-sm text-ink-muted">
          We will evaluate your requirement and respond with the corresponding commercial details.
        </p>
        <FormFields
          fields={quoteFormFields}
          values={values}
          errors={fieldErrors}
          errorPrefix="customer."
          idPrefix="quote"
          onChange={(name, value) => setValues((prev) => ({ ...prev, [name]: value }))}
        />
        <HoneypotField value={honeypot} onChange={setHoneypot} />
        {status === "error" && message && (
          <p
            className="mt-5 flex gap-2 rounded-lg bg-danger-soft p-3 text-sm text-danger"
            role="alert"
          >
            <CircleAlert className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
            <span>
              {message}
              {!Object.keys(fieldErrors).length && <FallbackContact />}
            </span>
          </p>
        )}
        <Button type="submit" size="lg" className="mt-5 w-full" disabled={status === "submitting"}>
          {status === "submitting" ? (
            <LoaderCircle className="size-5 animate-spin" aria-hidden="true" />
          ) : (
            <Send className="size-5" aria-hidden="true" />
          )}
          Request a Quotation
        </Button>
        <p className="mt-3 text-center text-xs text-ink-subtle">
          There is no obligation. See our{" "}
          <Link href="/privacy" className="underline">
            privacy policy
          </Link>
          .
        </p>
      </section>
    </form>
  );
}

function QuoteSent({
  reference,
  count,
  email,
}: {
  reference?: string;
  count: number;
  email?: string;
}) {
  return (
    <div
      className="mx-auto max-w-xl rounded-card border border-line bg-canvas px-6 py-12 text-center shadow-card"
      role="status"
    >
      <CircleCheck className="mx-auto size-12 text-success" aria-hidden="true" />
      <h2 className="mt-4 text-2xl font-bold text-ink">Thank you for your quotation request</h2>
      <p className="mt-2 text-ink-muted">
        We have received your requirement for {pluralize(count, "ingredient")}. We will evaluate the
        available options and communicate the corresponding commercial details
        {email ? (
          <>
            {" "}
            to <strong className="text-ink">{email}</strong>
          </>
        ) : null}
        .
      </p>
      {reference && (
        <p className="mt-6 inline-block rounded-lg bg-surface px-4 py-2 text-sm text-ink-muted">
          Reference <span className="font-mono font-semibold text-ink">{reference}</span>
        </p>
      )}
      <div className="mt-8 flex flex-wrap justify-center gap-3">
        <ButtonLink href="/products">Explore more ingredients</ButtonLink>
        <ButtonLink href="/" variant="secondary">
          Return to home
        </ButtonLink>
      </div>
    </div>
  );
}
