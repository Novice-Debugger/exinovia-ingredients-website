import { Download, Paperclip } from "lucide-react";
import type { ReactNode } from "react";
import type { CrmEmail } from "@/lib/crm/emails";
import type { ForwardInfo } from "@/lib/crm/reader";
import { dateTime } from "@/lib/crm/dates";
import { cn } from "@/lib/utils";
import { FormattedEmail } from "./formatted-email";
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

export function Avatar({
  name,
  tone = "blue",
  small,
}: {
  name: string;
  tone?: "blue" | "amber" | "navy";
  small?: boolean;
}) {
  return (
    <span
      aria-hidden="true"
      className={cn(
        "flex shrink-0 items-center justify-center rounded-full font-bold",
        small ? "size-7 text-[10.5px]" : "size-9 text-xs",
        tone === "amber"
          ? "bg-crm-amber-soft text-crm-amber"
          : tone === "navy"
            ? "bg-crm-navy text-white"
            : "bg-crm-blue-soft text-primary",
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

/** "Thu 24-12-2026 08:50", in India time, as Outlook shows it. */
export function outlookDate(date: Date) {
  const parts = new Intl.DateTimeFormat("en-GB", {
    timeZone: "Asia/Kolkata",
    weekday: "short",
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  }).formatToParts(date);
  const get = (t: string) => parts.find((p) => p.type === t)?.value ?? "";
  return `${get("weekday")} ${get("day")}-${get("month")}-${get("year")} ${get("hour")}:${get("minute")}`;
}

const kb = (size: number) =>
  size >= 1024 * 1024
    ? `${(size / 1024 / 1024).toFixed(1)} MB`
    : `${Math.max(1, Math.round(size / 1024))} KB`;

const extension = (name: string) =>
  (name.split(".").pop() ?? "").slice(0, 4).toUpperCase() || "FILE";

/** Attachment cards; Gmail emails can be downloaded (fetched from Gmail again). */
export function Attachments({ email }: { email: CrmEmail }) {
  if (email.attachments.length === 0) return null;
  const downloadable = email.origin === "gmail" && Boolean(email.externalId);
  return (
    <div className="flex flex-col gap-2">
      <p className="flex items-center gap-1.5 text-xs text-crm-muted">
        <Paperclip aria-hidden="true" className="size-3.5" />
        {email.attachments.length} attachment{email.attachments.length === 1 ? "" : "s"}
        {!downloadable && " · names only, the file is not kept"}
      </p>
      <ul className="flex flex-wrap gap-2">
        {email.attachments.map((a, i) => {
          const inner = (
            <>
              <span className="flex h-8 w-9 shrink-0 items-center justify-center rounded-[6px] bg-crm-red-soft text-[10px] font-bold text-crm-red">
                {extension(a.name)}
              </span>
              <span className="min-w-0">
                <span className="block truncate text-[13px] font-semibold text-ink">{a.name}</span>
                <span className="block text-[11.5px] text-crm-muted">{kb(a.size)}</span>
              </span>
              {downloadable && (
                <Download aria-hidden="true" className="size-4 shrink-0 text-crm-muted" />
              )}
            </>
          );
          const box =
            "flex max-w-[260px] items-center gap-2.5 rounded-[10px] border border-crm-line bg-canvas px-2.5 py-2";
          return (
            <li key={i}>
              {downloadable ? (
                <a
                  href={`/api/admin/emails/${email.id}/attachments/${i}`}
                  className={cn(box, "hover:border-crm-outline hover:no-underline")}
                  aria-label={`Download ${a.name}`}
                >
                  {inner}
                </a>
              ) : (
                <span className={box}>{inner}</span>
              )}
            </li>
          );
        })}
      </ul>
    </div>
  );
}

/**
 * One message, Outlook style: sender, To and Cc, when, attachments, then the text with read words
 * highlighted. A forwarded customer's message is read and shown separately.
 */
export function EmailMessage({
  email,
  terms = [],
  chip,
  actions,
  html,
}: {
  email: CrmEmail;
  terms?: string[];
  /** A label next to the sender, e.g. "Enquiry" or "Reference". */
  chip?: ReactNode;
  /** Reply / Forward buttons under the message. */
  actions?: ReactNode;
  /** The email as its sender formatted it, cleaned; shown first when there is one. */
  html?: string;
}) {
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
  const plainBody = <PlainBody ownText={ownText} original={original} terms={terms} />;
  return (
    <article className="flex flex-col gap-3">
      <div className="flex items-start gap-3">
        <Avatar
          name={email.fromName || email.fromEmail}
          tone={email.direction === "out" ? "navy" : "blue"}
        />
        <div className="min-w-0 flex-1 text-[13px]">
          <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-0.5">
            <p className="min-w-0 break-words">
              <b className="text-ink">
                {email.direction === "out"
                  ? `You · ${email.fromName || "Exinovia Ingredients"}`
                  : email.fromName || email.fromEmail}
              </b>{" "}
              <span className="text-crm-muted">&lt;{email.fromEmail || "unknown"}&gt;</span>
              {chip ? <span className="ml-1.5 inline-block align-middle">{chip}</span> : null}
            </p>
            <span className="shrink-0 text-xs text-crm-muted">{outlookDate(email.sentAt)}</span>
          </div>
          <p className="text-crm-muted">To: {email.to.join(", ") || "—"}</p>
          {email.cc.length > 0 && <p className="text-crm-muted">Cc: {email.cc.join(", ")}</p>}
        </div>
      </div>
      <div className="flex flex-col gap-3 sm:pl-12">
        <Attachments email={email} />
        {html ? (
          <FormattedEmail
            html={html}
            title={`Email: ${email.subject || "(no subject)"}`}
            plain={plainBody}
          />
        ) : (
          plainBody
        )}
        {actions}
        {original && (
          <p className="rounded-[10px] bg-crm-head px-3 py-2 text-xs text-crm-muted">
            The forwarded part was found and read separately: the real customer is the person in the
            original message, not the business that forwarded it.
          </p>
        )}
      </div>
    </article>
  );
}

/** The plain text: the email's own words, and a forwarded customer's message read separately. */
function PlainBody({
  ownText,
  original,
  terms,
}: {
  ownText: string;
  original?: ForwardInfo["original"];
  terms: string[];
}) {
  return (
    <>
      <div className="text-[14px] leading-relaxed break-words whitespace-pre-wrap text-crm-body">
        <Highlighted text={ownText.slice(0, 20_000)} terms={original ? [] : terms} />
      </div>
      {original && (
        <div className="rounded-[10px] border border-crm-amber-edge/40 bg-crm-amber-soft/50 p-3">
          <p className="inline-block rounded-[4px] bg-crm-amber-soft px-1.5 text-[11px] font-bold tracking-[0.08em] text-crm-amber uppercase">
            Customer&apos;s original message · read separately
          </p>
          <dl className="mt-2 grid grid-cols-[auto_1fr] gap-x-2 text-[12.5px] text-crm-body">
            <dt className="font-bold">From:</dt>
            <dd className="break-words">
              {original.name || original.email}
              {original.email && original.name ? ` <${original.email}>` : ""}
            </dd>
            {original.date && (
              <>
                <dt className="font-bold">Sent:</dt>
                <dd>{original.date}</dd>
              </>
            )}
          </dl>
          <div className="mt-2 text-[14px] leading-relaxed break-words whitespace-pre-wrap text-crm-body">
            <Highlighted text={original.text.slice(0, 20_000)} terms={terms} />
          </div>
        </div>
      )}
    </>
  );
}

/** An older message folded to one line; open it to read it in full. */
export function FoldedMessage({ email }: { email: CrmEmail }) {
  return (
    <details className="group rounded-[10px] border border-crm-line bg-canvas">
      <summary className="flex cursor-pointer list-none items-center gap-3 px-3 py-2.5 [&::-webkit-details-marker]:hidden">
        <Avatar
          name={email.fromName || email.fromEmail}
          tone={email.direction === "out" ? "navy" : "blue"}
          small
        />
        <span className="min-w-0 flex-1">
          <span className="flex items-baseline justify-between gap-2 text-[13px]">
            <b className="truncate text-ink">
              {email.direction === "out"
                ? "You · Exinovia Ingredients"
                : email.fromName || email.fromEmail}
            </b>
            <span className="shrink-0 text-xs text-crm-muted">{dateTime(email.sentAt)}</span>
          </span>
          <span className="block truncate text-xs text-crm-muted group-open:hidden">
            {email.subject ? `${email.subject} · ` : ""}
            {email.body.replace(/\s+/g, " ").slice(0, 160)}
          </span>
        </span>
      </summary>
      <div className="border-t border-crm-row p-3">
        <EmailMessage email={email} />
      </div>
    </details>
  );
}

/** Highlight terms from what the reader found in an email. */
export function readTerms(email: CrmEmail): string[] {
  return [
    ...(email.reading.enquiry?.highlights ?? []),
    ...(email.reading.prices?.highlights ?? []),
  ];
}
