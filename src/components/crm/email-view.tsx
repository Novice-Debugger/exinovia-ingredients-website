import { Paperclip } from "lucide-react";
import type { ReactNode } from "react";
import type { CrmEmail } from "@/lib/crm/emails";
import { dateTime } from "@/lib/crm/dates";
import { cn } from "@/lib/utils";
import { Chip } from "./ui";

/** Email display pieces: avatar, the body with read words highlighted, a forwarded original. */

const escapeRegExp = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

/** Marks each read term (longest first) in the text. */
export function Highlighted({ text, terms }: { text: string; terms: string[] }) {
  const unique = [...new Set(terms.map((t) => t.trim()).filter((t) => t.length >= 2))].sort(
    (a, b) => b.length - a.length,
  );
  if (unique.length === 0) return <>{text}</>;
  const pattern = new RegExp(`(${unique.map(escapeRegExp).join("|")})`, "gi");
  const parts = text.split(pattern);
  return (
    <>
      {parts.map((part, i) =>
        i % 2 === 1 ? (
          <mark key={i} className="rounded-[4px] bg-crm-teal-soft px-0.5 text-crm-navy">
            {part}
          </mark>
        ) : (
          part
        ),
      )}
    </>
  );
}

const initials = (name: string) =>
  name
    .replace(/[<>"]/g, "")
    .split(/[\s@.]+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0]!.toUpperCase())
    .join("") || "?";

export function Avatar({ name, tone = "blue" }: { name: string; tone?: "blue" | "amber" }) {
  return (
    <span
      aria-hidden="true"
      className={cn(
        "flex size-9 shrink-0 items-center justify-center rounded-full text-xs font-bold",
        tone === "amber" ? "bg-crm-amber-soft text-crm-amber" : "bg-crm-blue-soft text-primary",
      )}
    >
      {initials(name)}
    </span>
  );
}

export function categoryChip(email: CrmEmail): ReactNode {
  if (email.status === "failed") return <Chip tone="red">Not sent</Chip>;
  if (email.direction === "out" && email.origin === "crm")
    return <Chip tone="grey">Sent from the CRM</Chip>;
  if (email.enquiryReference) return <Chip tone="green">Linked · {email.enquiryReference}</Chip>;
  if (email.category === "potential" && !email.handledAt)
    return <Chip tone="amber">Potential enquiry</Chip>;
  if (email.supplierName) return <Chip tone="teal">Supplier · {email.supplierName}</Chip>;
  if (email.reading.supplierSuggestion) return <Chip tone="blue">Add as supplier?</Chip>;
  if (email.customerName) return <Chip tone="blue">Customer · not linked</Chip>;
  if (email.category === "ignored") return <Chip tone="grey">Automated</Chip>;
  return <Chip tone="grey">Not linked</Chip>;
}

/** One message: who from, to whom, when, and the text with read words highlighted. */
export function EmailMessage({ email, terms = [] }: { email: CrmEmail; terms?: string[] }) {
  const forward = email.reading.forward;
  const original = forward?.forwarded ? forward.original : undefined;
  const ownText =
    original && email.body.includes(original.text.slice(0, 40))
      ? email.body
          .slice(0, email.body.indexOf(original.text.slice(0, 40)))
          .replace(
            /[-–—_\s]*(Forwarded message|Original Message|Begin forwarded message)[\s\S]*$/i,
            "",
          )
          .trim()
      : email.body;
  return (
    <article className="flex flex-col gap-3">
      <div className="flex items-start gap-3">
        <Avatar name={email.fromName || email.fromEmail} />
        <div className="min-w-0 text-[13px]">
          <p className="font-bold break-words text-ink">
            {email.fromName || email.fromEmail}{" "}
            <span className="font-normal text-crm-muted">
              &lt;{email.fromEmail || "unknown"}&gt;
            </span>
          </p>
          <p className="text-crm-muted">
            to {email.to.join(", ") || "—"} · {dateTime(email.sentAt)}
          </p>
        </div>
      </div>
      <div className="text-[14px] leading-relaxed break-words whitespace-pre-wrap text-crm-body">
        <Highlighted text={ownText.slice(0, 20_000)} terms={original ? [] : terms} />
      </div>
      {original && (
        <div className="rounded-[10px] border border-crm-amber-edge/40 bg-crm-amber-soft/50 p-3">
          <p className="text-[11.5px] font-bold tracking-[0.08em] text-crm-amber uppercase">
            Original message · from the customer
          </p>
          <p className="mt-1 text-xs text-crm-muted">
            From: <b className="text-ink">{original.name || original.email}</b>
            {original.email ? ` <${original.email}>` : ""}
            {original.date ? ` · ${original.date}` : ""}
          </p>
          <div className="mt-2 text-[14px] leading-relaxed break-words whitespace-pre-wrap text-crm-body">
            <Highlighted text={original.text.slice(0, 20_000)} terms={terms} />
          </div>
        </div>
      )}
      {original && (
        <p className="rounded-[10px] bg-crm-head px-3 py-2 text-xs text-crm-muted">
          The forwarded part was found and read separately: the customer is the person in the
          original message, not the business that forwarded it.
        </p>
      )}
      {email.attachments.length > 0 && (
        <ul className="flex flex-wrap gap-2 text-xs">
          {email.attachments.map((a, i) => (
            <li key={i} className="rounded-full border border-crm-line px-2.5 py-1 text-crm-body">
              <Paperclip aria-hidden="true" className="mr-1 inline size-3" />
              {a.name} · {Math.max(1, Math.round(a.size / 1024))} KB
            </li>
          ))}
        </ul>
      )}
    </article>
  );
}

/** Highlight terms from what the reader found in an email. */
export function readTerms(email: CrmEmail): string[] {
  return [
    ...(email.reading.enquiry?.highlights ?? []),
    ...(email.reading.prices?.highlights ?? []),
  ];
}
