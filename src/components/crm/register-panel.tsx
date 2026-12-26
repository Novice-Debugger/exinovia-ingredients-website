"use client";

import { useState } from "react";
import {
  addToEnquiryAction,
  dismissEmailAction,
  registerEmailAction,
} from "@/app/admin/email/actions";
import type { RegisterDefaults } from "@/lib/crm/register-defaults";
import { quantityUnits } from "@/lib/crm/values";
import { cn } from "@/lib/utils";
import { ActionButton, CrmForm } from "./crm-form";
import { btn, Chip, field } from "./ui";

interface Row {
  id: number;
  name: string;
  cas: string;
  grade: string;
  quantity: string;
  unit: string;
  match?: string;
  listed?: boolean;
}

const ackSubject = (subject: string) =>
  `${/^(re|aw|sv):/i.test(subject.trim()) ? subject.trim() : `Re: ${subject.trim() || "(no subject)"}`} [code on registering]`;

/**
 * Register an email as an enquiry: fresh or reference, the referrer, the customer, products read
 * from the email (editable), the owner, and the acknowledgement (a reply in the same thread with
 * the code in the subject). The code is generated only when "Register" is pressed.
 */
export function RegisterPanel({
  defaults,
  team,
  ownerId,
  formId = "register-form",
  compact = false,
}: {
  defaults: RegisterDefaults;
  team: { id: string; name: string }[];
  ownerId: string;
  formId?: string;
  compact?: boolean;
}) {
  const [type, setType] = useState(defaults.type);
  const [sendAck, setSendAck] = useState(defaults.ackDefault && Boolean(defaults.customer.email));
  const [editingAck, setEditingAck] = useState(false);
  const [customerEmail, setCustomerEmail] = useState(defaults.customer.email);
  const [customerName, setCustomerName] = useState(defaults.customer.name);
  const [referrerName, setReferrerName] = useState(defaults.referrer.business);
  const [rows, setRows] = useState<Row[]>(() =>
    (defaults.products.length
      ? defaults.products
      : [
          {
            name: "",
            cas: "",
            grade: "",
            unit: "kg",
            quantity: undefined,
            match: undefined,
            listed: undefined,
          },
        ]
    ).map((p, id) => ({
      id,
      name: p.name,
      cas: p.cas,
      grade: p.grade,
      quantity: p.quantity === undefined ? "" : String(p.quantity),
      unit: p.unit || "kg",
      match: p.match,
      listed: p.listed,
    })),
  );
  const ackBody = defaults.ackTemplate
    .replace(/\{name\}/g, customerName || "Sir/Madam")
    .replace(/\{reference\}/g, "[code on registering]")
    .replace(/\{sender\}/g, team.find((t) => t.id === ownerId)?.name ?? "Team Exinovia");
  const update = (id: number, change: Partial<Row>) =>
    setRows((all) => all.map((r) => (r.id === id ? { ...r, ...change, match: undefined } : r)));

  return (
    <div className="flex flex-col gap-3">
      <CrmForm
        id={formId}
        action={registerEmailAction}
        submitLabel={type === "reference" ? "Register as reference enquiry" : "Register enquiry"}
        pendingLabel="Registering…"
      >
        <input type="hidden" name="emailId" value={defaults.emailId} />
        <div className="flex flex-col gap-4">
          <fieldset>
            <legend className={field.label}>Enquiry type</legend>
            <div className={cn("grid gap-2", !compact && "sm:grid-cols-2")}>
              {(
                [
                  ["fresh", "Fresh enquiry", "Came to us directly from the customer"],
                  ["reference", "Reference enquiry", "Forwarded to us by another business"],
                ] as const
              ).map(([value, label, hint]) => (
                <label
                  key={value}
                  className={cn(
                    "flex cursor-pointer items-start gap-2.5 rounded-[10px] border p-3",
                    type === value
                      ? "border-primary bg-crm-blue-soft/60 ring-1 ring-primary"
                      : "border-crm-line",
                  )}
                >
                  <input
                    type="radio"
                    name="type"
                    value={value}
                    checked={type === value}
                    onChange={() => setType(value)}
                    className="mt-0.5 size-4 accent-primary"
                  />
                  <span>
                    <b className="block text-sm text-ink">{label}</b>
                    <span className="text-xs text-crm-muted">{hint}</span>
                  </span>
                </label>
              ))}
            </div>
          </fieldset>

          {type === "reference" && (
            <fieldset className="grid gap-3 rounded-[10px] border border-crm-amber-edge/40 bg-crm-amber-soft/60 p-3 sm:grid-cols-2">
              <legend className="sr-only">Referred by</legend>
              <p className="text-[11.5px] font-bold tracking-[0.08em] text-crm-amber uppercase sm:col-span-2">
                Referred by
              </p>
              <label>
                <span className={field.label}>Business</span>
                <input
                  name="referrerBusiness"
                  defaultValue={defaults.referrer.business}
                  onChange={(e) => setReferrerName(e.target.value)}
                  className={field.input}
                />
              </label>
              <label>
                <span className={field.label}>Contact email</span>
                <input
                  name="referrerEmail"
                  type="email"
                  defaultValue={defaults.referrer.email}
                  className={field.input}
                />
              </label>
              <label className="flex items-center gap-2 text-[13px] text-crm-body sm:col-span-2">
                <input
                  type="checkbox"
                  name="thankReferrer"
                  value="yes"
                  defaultChecked
                  className="size-4 accent-primary"
                />
                Thank the business when this enquiry is won (a draft for you to send)
              </label>
            </fieldset>
          )}

          <fieldset className={cn("grid gap-3", !compact && "sm:grid-cols-2")}>
            <legend className="mb-1 text-[11.5px] font-bold tracking-[0.08em] text-crm-muted uppercase">
              Customer{type === "reference" ? " · from the original message" : ""}
            </legend>
            <label>
              <span className={field.label}>Contact name</span>
              <input
                name="name"
                defaultValue={defaults.customer.name}
                onChange={(e) => setCustomerName(e.target.value)}
                className={field.input}
              />
            </label>
            <label>
              <span className={field.label}>Company</span>
              <input
                name="organisation"
                defaultValue={defaults.customer.organisation}
                className={field.input}
              />
            </label>
            <label>
              <span className={field.label}>Contact email</span>
              <input
                name="email"
                type="email"
                defaultValue={defaults.customer.email}
                onChange={(e) => setCustomerEmail(e.target.value)}
                className={field.input}
              />
            </label>
            <label>
              <span className={field.label}>Phone</span>
              <input name="phone" defaultValue={defaults.customer.phone} className={field.input} />
            </label>
            <label>
              <span className={field.label}>Deliver to</span>
              <input name="deliverTo" defaultValue={defaults.deliverTo} className={field.input} />
            </label>
            <label>
              <span className={field.label}>Needed by</span>
              <input
                name="neededBy"
                defaultValue={defaults.neededBy}
                className={field.input}
                placeholder="e.g. this week"
              />
            </label>
          </fieldset>
          {defaults.existingCustomer ? (
            <p className="-mt-2 text-xs text-crm-green">
              Existing customer: {defaults.existingCustomer.name}. The enquiry is added to their
              record.
            </p>
          ) : defaults.sameCompany ? (
            <label className="-mt-2 flex items-start gap-2 rounded-[8px] bg-crm-amber-soft px-3 py-2 text-xs text-ink">
              <input
                type="checkbox"
                name="joinCustomer"
                value={defaults.sameCompany.id}
                className="mt-0.5 size-4 shrink-0 accent-primary"
              />
              <span>
                New person at <b>{defaults.sameCompany.domain}</b>, the domain of the buyer{" "}
                <b>{defaults.sameCompany.name}</b>. Tick to add them as its contact; the enquiry
                stays linked to them. Unticked, a new customer record is created.
              </span>
            </label>
          ) : (
            <p className="-mt-2 rounded-[8px] bg-crm-amber-soft px-3 py-1.5 text-xs text-crm-amber">
              New customer · no match by email. A customer record is created when you register.
            </p>
          )}

          <fieldset>
            <legend className="mb-1 text-[11.5px] font-bold tracking-[0.08em] text-crm-muted uppercase">
              Products
            </legend>
            <ul className="@container flex flex-col gap-2">
              {rows.map((row, i) => (
                <li
                  key={row.id}
                  className={cn(
                    "grid grid-cols-2 gap-2 rounded-[10px] border border-crm-line p-2.5",
                    "@2xl:grid-cols-[2fr_1fr_1fr_0.9fr_0.8fr_auto] @2xl:items-end",
                  )}
                >
                  <label className="col-span-2 @2xl:col-span-1">
                    <span className={field.label}>Product {i + 1}</span>
                    <input
                      name="productName"
                      value={row.name}
                      onChange={(e) => update(row.id, { name: e.target.value })}
                      className={field.input}
                    />
                  </label>
                  <label>
                    <span className={field.label}>CAS</span>
                    <input
                      name="productCas"
                      value={row.cas}
                      onChange={(e) => update(row.id, { cas: e.target.value })}
                      className={field.input}
                    />
                  </label>
                  <label>
                    <span className={field.label}>Grade</span>
                    <input
                      name="productGrade"
                      value={row.grade}
                      onChange={(e) => update(row.id, { grade: e.target.value })}
                      className={field.input}
                    />
                  </label>
                  <label>
                    <span className={field.label}>Quantity</span>
                    <input
                      name="productQuantity"
                      inputMode="decimal"
                      value={row.quantity}
                      onChange={(e) => update(row.id, { quantity: e.target.value })}
                      className={field.input}
                    />
                  </label>
                  <label>
                    <span className={field.label}>Unit</span>
                    <select
                      name="productUnit"
                      value={row.unit}
                      onChange={(e) => update(row.id, { unit: e.target.value })}
                      className={field.input}
                    >
                      {quantityUnits.map((u) => (
                        <option key={u}>{u}</option>
                      ))}
                    </select>
                  </label>
                  <div className="col-span-2 flex items-center gap-2 empty:hidden @2xl:col-span-1 @2xl:pb-1.5">
                    {row.match && <Chip tone={row.listed ? "green" : "amber"}>{row.match}</Chip>}
                    {rows.length > 1 && (
                      <button
                        type="button"
                        onClick={() => setRows(rows.filter((r) => r.id !== row.id))}
                        className={cn(btn.base, btn.quiet, btn.small)}
                        aria-label={`Remove product ${i + 1}`}
                      >
                        Remove
                      </button>
                    )}
                  </div>
                </li>
              ))}
            </ul>
            {rows.length < 20 && (
              <button
                type="button"
                onClick={() =>
                  setRows([
                    ...rows,
                    {
                      id: Math.max(...rows.map((r) => r.id)) + 1,
                      name: "",
                      cas: "",
                      grade: "",
                      quantity: "",
                      unit: "kg",
                    },
                  ])
                }
                className={cn(btn.base, btn.quiet, btn.small, "mt-1")}
              >
                + Add a product
              </button>
            )}
          </fieldset>

          <div className={cn("grid gap-3", !compact && "sm:grid-cols-2")}>
            <label>
              <span className={field.label}>Owner</span>
              <select name="owner" defaultValue={ownerId} className={field.input}>
                {team.map((u) => (
                  <option key={u.id} value={u.id}>
                    {u.name}
                  </option>
                ))}
              </select>
            </label>
            <label>
              <span className={field.label}>Notes</span>
              <input
                name="message"
                defaultValue={
                  defaults.notes ??
                  [
                    defaults.wantsCoa ? "COA needed" : "",
                    defaults.wantsSample ? "Sample asked for" : "",
                  ]
                    .filter(Boolean)
                    .join(" · ")
                }
                className={field.input}
              />
            </label>
          </div>

          <div className="rounded-[12px] border border-crm-line p-3">
            <label className="flex items-center gap-2 text-sm font-semibold text-ink">
              <input
                type="checkbox"
                name="sendAck"
                value="yes"
                checked={sendAck}
                onChange={(e) => setSendAck(e.target.checked)}
                className="size-[18px] accent-primary"
              />
              Send acknowledgement to the customer
            </label>
            {sendAck && (
              <div className="mt-2 overflow-hidden rounded-[10px] border border-crm-line text-[13px] text-crm-body">
                <p className="flex items-center justify-between border-b border-crm-line bg-crm-head px-3 py-2 text-[11px] font-bold tracking-[0.08em] text-crm-muted uppercase">
                  Draft reply · same thread
                </p>
                <dl className="grid grid-cols-[64px_1fr] gap-y-1.5 border-b border-crm-row px-3 py-2">
                  <dt className="text-crm-muted">To</dt>
                  <dd className="break-words">
                    {customerName || "Customer"} &lt;{customerEmail || "add the email above"}&gt;
                  </dd>
                  <dt className="text-crm-muted">Subject</dt>
                  <dd className="break-words">{ackSubject(defaults.subject)}</dd>
                </dl>
                {editingAck ? (
                  <textarea
                    name="ackText"
                    key={ackBody}
                    defaultValue={ackBody}
                    rows={8}
                    aria-label="Acknowledgement message"
                    className={cn(field.textarea, "m-0 rounded-none border-0")}
                  />
                ) : (
                  <>
                    <input type="hidden" name="ackText" value={ackBody} />
                    <p className="px-3 py-2.5 leading-relaxed whitespace-pre-wrap">{ackBody}</p>
                  </>
                )}
                <p className="flex flex-wrap items-center justify-between gap-2 border-t border-crm-row px-3 py-2 text-xs text-crm-muted">
                  <span>
                    Sent as a reply in the same email thread · [code on registering] becomes the new
                    code.
                  </span>
                  {!editingAck && (
                    <button
                      type="button"
                      onClick={() => setEditingAck(true)}
                      className="font-semibold text-primary hover:underline"
                    >
                      Edit message
                    </button>
                  )}
                </p>
              </div>
            )}
            {type === "reference" && (
              <label className="mt-3 flex items-center gap-2 text-sm text-ink">
                <input
                  type="checkbox"
                  name="thankNow"
                  value="yes"
                  defaultChecked={defaults.thankDefault}
                  className="size-[18px] accent-primary"
                />
                Send a thank-you to {referrerName || "the business"} now (optional)
              </label>
            )}
          </div>
          <p className="text-xs text-crm-muted">
            Registering creates the next code (EI-ENQ-2026-1NNNN) and starts matching suppliers.
          </p>
        </div>
      </CrmForm>

      <details className="rounded-[12px] border border-crm-line px-3 py-2">
        <summary className="cursor-pointer text-sm font-semibold text-primary">
          Add to a registered enquiry
        </summary>
        <CrmForm
          action={addToEnquiryAction}
          submitLabel="Add to enquiry"
          small
          inline
          className="mt-2"
        >
          <input type="hidden" name="emailId" value={defaults.emailId} />
          <input type="hidden" name="go" value="yes" />
          <label className="min-w-[220px] flex-1">
            <span className={field.label}>Enquiry code</span>
            <input
              name="reference"
              required
              placeholder="EI-ENQ-2026-10023"
              className={field.input}
            />
          </label>
        </CrmForm>
      </details>
      <div>
        <ActionButton
          action={dismissEmailAction}
          fields={{ emailId: defaults.emailId }}
          className={cn(btn.base, btn.outline, btn.small)}
        >
          Not an enquiry
        </ActionButton>
      </div>
    </div>
  );
}
