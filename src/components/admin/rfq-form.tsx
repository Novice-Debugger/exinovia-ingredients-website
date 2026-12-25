"use client";

import { Mail, Send } from "lucide-react";
import { startTransition, useActionState, useMemo, useState, type FormEvent } from "react";
import type { FormState } from "@/components/admin/action-form";
import { controlStyles } from "@/components/ui/form-controls";
import { renderRfqEmail, type RfqCompany } from "@/lib/admin/rfq-email";
import { cn } from "@/lib/utils";

export interface RfqFormSupplier {
  id: string;
  name: string;
  contactName: string;
  emails: string[];
  /** Why it starts unticked, if it does: "Not using now", "Do not use". */
  inactiveLabel?: string;
}

const input = controlStyles(false, "mt-1 block h-10 w-full");

/**
 * Writes a request for quotation: who it goes to, what is needed, a live preview of the email each
 * supplier receives, and either a test to yourself or the real send.
 */
export function RfqForm({
  action,
  suppliers,
  ingredient,
  ingredientNames,
  sender,
  senderEmail,
  company,
  maxRecipients,
}: {
  action: (state: FormState, data: FormData) => Promise<FormState>;
  suppliers: RfqFormSupplier[];
  ingredient: string;
  ingredientNames: string[];
  sender: string;
  senderEmail: string;
  company: RfqCompany;
  maxRecipients: number;
}) {
  const [state, formAction, pending] = useActionState(action, {});
  const [chosen, setChosen] = useState(
    () => new Set(suppliers.filter((s) => s.emails.length && !s.inactiveLabel).map((s) => s.id)),
  );
  const [fields, setFields] = useState({
    ingredient,
    grade: "",
    quantity: "",
    deliveryTo: "",
    neededBy: "",
    message: "",
  });
  const [intent, setIntent] = useState<"send" | "test">("send");
  const set = (name: keyof typeof fields) => (event: { target: { value: string } }) =>
    setFields((f) => ({ ...f, [name]: event.target.value }));

  const ticked = suppliers.filter((s) => chosen.has(s.id));
  const first = ticked[0] ?? suppliers[0];
  const preview = useMemo(
    () =>
      first &&
      renderRfqEmail(
        {
          ...fields,
          ingredient: { key: "", name: fields.ingredient.trim() || "…" },
          ref: "EI-RFQ-2026-1XXXX",
          subject: `Request for quotation: ${fields.ingredient.trim() || "…"} [EI-RFQ-2026-1XXXX]`,
        },
        { supplierName: first.name, contactName: first.contactName },
        { name: sender, email: senderEmail },
        company,
      ),
    [fields, first, sender, senderEmail, company],
  );

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    // The button pressed says whether this is the test or the real send.
    const submitter = (event.nativeEvent as SubmitEvent).submitter as HTMLButtonElement | null;
    const data = new FormData(event.currentTarget);
    data.set("intent", submitter?.value === "test" ? "test" : "send");
    startTransition(() => formAction(data));
  }

  const count = ticked.length;
  const tooMany = count > maxRecipients;

  return (
    <form onSubmit={submit} method="post" className="mt-6 grid gap-6 lg:grid-cols-[1fr_1fr]">
      <div className="space-y-6">
        <fieldset className="rounded-[14px] border border-crm-line bg-canvas p-5">
          <legend className="px-1 text-base font-bold text-ink">
            Suppliers ({count} of {suppliers.length} ticked)
          </legend>
          <p className="text-sm text-crm-muted">
            Each supplier gets a separate email. No one sees who else was asked.
          </p>
          <ul className="mt-3 max-h-72 divide-y divide-hairline overflow-y-auto rounded-[10px] border border-crm-line">
            {suppliers.map((s) => {
              const disabled = s.emails.length === 0;
              return (
                <li key={s.id}>
                  <label
                    className={cn(
                      "flex items-start gap-3 px-3 py-2.5 text-sm",
                      disabled ? "opacity-60" : "cursor-pointer hover:bg-frost",
                    )}
                  >
                    <input
                      type="checkbox"
                      name="supplier"
                      value={s.id}
                      disabled={disabled}
                      checked={chosen.has(s.id)}
                      onChange={() =>
                        setChosen((prev) => {
                          const next = new Set(prev);
                          if (next.has(s.id)) next.delete(s.id);
                          else next.add(s.id);
                          return next;
                        })
                      }
                      className="mt-0.5 size-4 accent-primary"
                    />
                    <span className="min-w-0">
                      <span className="font-semibold text-ink">{s.name}</span>
                      {s.inactiveLabel && (
                        <span className="ml-2 rounded-full bg-crm-head px-2 py-0.5 text-xs text-crm-muted">
                          {s.inactiveLabel}
                        </span>
                      )}
                      <span className="block truncate text-xs text-crm-muted">
                        {disabled ? "No email address saved" : s.emails.join(", ")}
                      </span>
                    </span>
                  </label>
                </li>
              );
            })}
          </ul>
        </fieldset>

        <fieldset className="rounded-[14px] border border-crm-line bg-canvas p-5">
          <legend className="px-1 text-base font-bold text-ink">What you need</legend>
          <div className="grid gap-4 sm:grid-cols-2">
            <label className="block sm:col-span-2">
              <span className="text-sm font-medium text-ink">Ingredient</span>
              <input
                name="ingredient"
                required
                list="rfq-ingredients"
                value={fields.ingredient}
                onChange={set("ingredient")}
                autoComplete="off"
                maxLength={200}
                className={input}
              />
              <datalist id="rfq-ingredients">
                {ingredientNames.map((n) => (
                  <option key={n} value={n} />
                ))}
              </datalist>
            </label>
            {(
              [
                ["grade", "Grade / specification", "e.g. 5% withanolides, USP"],
                ["quantity", "Quantity", "e.g. 500 kg"],
                ["deliveryTo", "Delivery to", "e.g. Ahmedabad, Gujarat"],
                ["neededBy", "Needed by", "e.g. 15 January 2027"],
              ] as const
            ).map(([name, label, placeholder]) => (
              <label key={name} className="block">
                <span className="text-sm font-medium text-ink">
                  {label} <span className="font-normal text-ink-subtle">(optional)</span>
                </span>
                <input
                  name={name}
                  value={fields[name]}
                  onChange={set(name)}
                  placeholder={placeholder}
                  maxLength={200}
                  autoComplete="off"
                  className={input}
                />
              </label>
            ))}
            <label className="block sm:col-span-2">
              <span className="text-sm font-medium text-ink">
                Message <span className="font-normal text-ink-subtle">(optional)</span>
              </span>
              <textarea
                name="message"
                rows={4}
                value={fields.message}
                onChange={set("message")}
                maxLength={3000}
                placeholder="Anything else the suppliers should know, e.g. packing or documents you need."
                className={controlStyles(false, "mt-1 block w-full py-2")}
              />
            </label>
          </div>
        </fieldset>

        <div className="rounded-[14px] border border-crm-line bg-canvas p-5">
          <label className="flex items-start gap-3 text-sm text-ink">
            <input
              type="checkbox"
              name="confirm"
              value="yes"
              className="mt-0.5 size-4 accent-primary"
            />
            <span>
              Send {count} separate email{count === 1 ? "" : "s"}, one to each ticked supplier.
              Replies go to {company.email}.
            </span>
          </label>
          {state.message && (
            <div
              role={state.ok ? "status" : "alert"}
              className={cn(
                "mt-4 rounded-[10px] border px-3 py-2 text-sm",
                state.ok
                  ? "border-accent/40 bg-accent-soft text-ink"
                  : "border-danger/30 bg-danger-soft text-ink",
              )}
            >
              {state.message}
            </div>
          )}
          {tooMany && (
            <p role="alert" className="mt-3 text-sm text-danger">
              Tick at most {maxRecipients} suppliers per request.
            </p>
          )}
          <div className="mt-4 flex flex-wrap gap-3">
            <button
              type="submit"
              value="send"
              onClick={() => setIntent("send")}
              disabled={pending || count === 0 || tooMany}
              className="inline-flex h-10 items-center gap-1.5 rounded-[10px] bg-primary px-5 text-sm font-semibold text-white hover:bg-primary-hover disabled:opacity-60"
            >
              <Send className="size-4" aria-hidden="true" />
              {pending && intent === "send"
                ? "Sending…"
                : `Send to ${count} supplier${count === 1 ? "" : "s"}`}
            </button>
            <button
              type="submit"
              value="test"
              onClick={() => setIntent("test")}
              disabled={pending || count === 0}
              className="inline-flex h-10 items-center gap-1.5 rounded-[10px] border border-crm-line bg-canvas px-4 text-sm font-semibold text-primary hover:border-primary disabled:opacity-60"
            >
              <Mail className="size-4" aria-hidden="true" />
              {pending && intent === "test" ? "Sending test…" : "Send a test to me"}
            </button>
          </div>
          <p className="mt-2 text-xs text-ink-subtle">
            The test goes only to {senderEmail}, so you can check how the email looks.
          </p>
        </div>
      </div>

      <section aria-labelledby="preview-heading" className="lg:sticky lg:top-6 lg:self-start">
        <h2 id="preview-heading" className="text-base font-bold text-ink">
          Preview{first ? ` (as ${first.name} receives it)` : ""}
        </h2>
        {preview ? (
          <div className="mt-3 rounded-[14px] border border-crm-line bg-canvas p-5 text-sm">
            <p className="text-crm-muted">
              <span className="font-semibold text-ink">Subject:</span> {preview.subject}
            </p>
            <p className="mt-1 text-crm-muted">
              <span className="font-semibold text-ink">Reply to:</span> {company.email}
            </p>
            <pre className="mt-4 font-sans text-[13.5px] leading-relaxed whitespace-pre-wrap text-ink">
              {preview.text}
            </pre>
            <p className="mt-4 text-xs text-ink-subtle">
              The reference number is given when you send.
            </p>
          </div>
        ) : (
          <p className="mt-3 text-sm text-crm-muted">Tick a supplier to see the email.</p>
        )}
      </section>
    </form>
  );
}
