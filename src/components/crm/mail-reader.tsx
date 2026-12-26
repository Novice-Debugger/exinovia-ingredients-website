import {
  ExternalLink,
  Flag,
  Forward,
  Link2,
  MailOpen,
  MoreHorizontal,
  Reply,
  ReplyAll,
} from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";
import {
  addToEnquiryAction,
  dismissEmailAction,
  emailStateAction,
  replyEmailAction,
} from "@/app/admin/email/actions";
import type { CrmEmail } from "@/lib/crm/emails";
import { cn } from "@/lib/utils";
import { ActionButton, CrmForm } from "./crm-form";
import { EmailMessage, FoldedMessage } from "./email-view";
import { ButtonLink, Card, field } from "./ui";

export type ComposeMode = "reply" | "all" | "forward";

export const composeMode = (value: unknown): ComposeMode | undefined =>
  value === "reply" || value === "all" || value === "forward" ? value : undefined;

const tool =
  "inline-flex h-8 items-center gap-1.5 rounded-[8px] px-2.5 text-[13px] font-semibold text-crm-body hover:bg-crm-blue-soft hover:text-primary hover:no-underline";

/** Who a reply, reply-all or forward goes to. */
function recipients(email: CrmEmail, mode: ComposeMode, own: Set<string>) {
  if (mode === "forward") return { to: "", cc: "" };
  const sender = email.direction === "in" ? email.fromEmail : (email.to[0] ?? "");
  if (mode === "reply")
    return { to: email.direction === "in" ? email.fromEmail : email.to.join(", "), cc: "" };
  const others = [...email.to, ...email.cc]
    .map((a) => a.toLowerCase())
    .filter((a) => a && a !== sender.toLowerCase() && !own.has(a));
  return { to: sender, cc: [...new Set(others)].join(", ") };
}

/**
 * An email opened in the CRM, Outlook style: the subject, a toolbar, the conversation (older
 * messages folded to one line, the chosen one in full) and, when asked for, a reply, reply-all or
 * forward form under it.
 */
export function MailReader({
  email,
  thread,
  compose,
  href,
  own,
  terms,
  chips,
  chip,
  sentFrom,
  canModify,
  note,
  html,
  mark,
}: {
  email: CrmEmail;
  /** The conversation, oldest first, including this email. */
  thread: CrmEmail[];
  compose?: ComposeMode;
  /** This page's address with compose set (or removed). */
  href: (compose?: ComposeMode) => string;
  own: Set<string>;
  terms: string[];
  chips?: ReactNode;
  /** The label next to the sender's name. */
  chip?: ReactNode;
  /** The mailbox replies are sent from. */
  sentFrom?: string;
  /** Whether Flag and Mark unread also change Gmail. */
  canModify: boolean;
  note?: ReactNode;
  /** The open email as its sender formatted it (cleaned), when it has one. */
  html?: string;
  /** "This conversation is with a buyer / supplier / manufacturer". */
  mark?: ReactNode;
}) {
  const others = thread.filter((m) => m.id !== email.id);
  const r = compose ? recipients(email, compose, own) : undefined;
  const gmailLink =
    email.origin === "gmail" && email.externalId
      ? `https://mail.google.com/mail/?authuser=${encodeURIComponent(email.mailbox)}#all/${encodeURIComponent(email.externalId)}`
      : undefined;
  const stateNote =
    email.origin === "gmail" && !canModify ? " (CRM only until the mailbox is reconnected)" : "";
  return (
    <div className="flex min-w-0 flex-col gap-4">
      <Card className="overflow-visible">
        <div className="px-[18px] pt-4">
          <h2 className="font-display text-lg font-bold break-words text-crm-navy">
            {email.subject || "(no subject)"}
          </h2>
          <div className="mt-1.5 flex flex-wrap items-center gap-2">
            {chips}
            {email.flagged && (
              <span className="inline-flex items-center gap-1 text-xs font-bold text-crm-red">
                <Flag aria-hidden="true" className="size-3.5 fill-current" /> Flagged
              </span>
            )}
          </div>
          {mark && <div className="mt-2.5">{mark}</div>}
        </div>
        <div
          role="toolbar"
          aria-label="Email actions"
          className="mx-[18px] mt-3 flex flex-wrap items-center gap-0.5 rounded-[10px] bg-crm-head px-1.5 py-1"
        >
          <Link href={`${href("reply")}#composer`} className={tool} scroll={false}>
            <Reply aria-hidden="true" className="size-4" /> Reply
          </Link>
          <Link href={`${href("all")}#composer`} className={tool} scroll={false}>
            <ReplyAll aria-hidden="true" className="size-4" /> Reply all
          </Link>
          <Link href={`${href("forward")}#composer`} className={tool} scroll={false}>
            <Forward aria-hidden="true" className="size-4" /> Forward
          </Link>
          <span aria-hidden="true" className="mx-1 h-5 w-px bg-crm-line" />
          <ActionButton
            action={emailStateAction}
            fields={{ emailId: email.id, what: "flagged", on: email.flagged ? "0" : "1" }}
            className={cn(tool, email.flagged && "text-crm-red")}
            ariaPressed={email.flagged}
            title={`Flag${stateNote}`}
          >
            <Flag aria-hidden="true" className={cn("size-4", email.flagged && "fill-current")} />
            {email.flagged ? "Flagged" : "Flag"}
          </ActionButton>
          <ActionButton
            action={emailStateAction}
            fields={{ emailId: email.id, what: "unread", on: email.unread ? "0" : "1" }}
            className={tool}
            title={`${email.unread ? "Mark read" : "Mark unread"}${stateNote}`}
          >
            <MailOpen aria-hidden="true" className="size-4" />
            {email.unread ? "Mark read" : "Mark unread"}
          </ActionButton>
          {!email.enquiryId && (
            <details className="relative">
              <summary
                className={cn(tool, "cursor-pointer list-none [&::-webkit-details-marker]:hidden")}
              >
                <Link2 aria-hidden="true" className="size-4" /> Link to enquiry
              </summary>
              <div className="absolute left-0 z-40 mt-1 w-72 rounded-[10px] border border-crm-line bg-canvas p-3 shadow-lg">
                <CrmForm action={addToEnquiryAction} submitLabel="Link" small>
                  <input type="hidden" name="emailId" value={email.id} />
                  <label className="block">
                    <span className={field.label}>Enquiry code</span>
                    <input
                      name="reference"
                      required
                      placeholder="EI-ENQ-2026-10023"
                      className={field.input}
                    />
                  </label>
                </CrmForm>
              </div>
            </details>
          )}
          <details className="relative">
            <summary
              className={cn(tool, "cursor-pointer list-none [&::-webkit-details-marker]:hidden")}
            >
              <MoreHorizontal aria-hidden="true" className="size-4" /> More
            </summary>
            <div className="absolute left-0 z-40 mt-1 w-56 rounded-[10px] border border-crm-line bg-canvas p-1 shadow-lg">
              {email.enquiryReference && (
                <Link
                  href={`/admin/enquiries/${email.enquiryReference}?view=all`}
                  className="block rounded-[6px] px-3 py-2 text-[13px] font-semibold text-crm-body hover:bg-crm-hover hover:no-underline"
                >
                  Open {email.enquiryReference}
                </Link>
              )}
              {email.supplierId && (
                <Link
                  href={`/admin/suppliers/${email.supplierId}`}
                  className="block rounded-[6px] px-3 py-2 text-[13px] font-semibold text-crm-body hover:bg-crm-hover hover:no-underline"
                >
                  Supplier profile
                </Link>
              )}
              {!email.enquiryId && !email.supplierId && (
                <ActionButton
                  action={dismissEmailAction}
                  fields={{ emailId: email.id }}
                  className="block w-full rounded-[6px] px-3 py-2 text-left text-[13px] font-semibold text-crm-body hover:bg-crm-hover"
                >
                  Not an enquiry · hide from Potential
                </ActionButton>
              )}
              <Link
                href={`${href("forward")}#composer`}
                className="block rounded-[6px] px-3 py-2 text-[13px] font-semibold text-crm-body hover:bg-crm-hover hover:no-underline"
              >
                Forward to a colleague
              </Link>
            </div>
          </details>
          {gmailLink && (
            <a
              href={gmailLink}
              target="_blank"
              rel="noopener noreferrer"
              className={cn(tool, "ml-auto text-primary")}
            >
              <ExternalLink aria-hidden="true" className="size-4" /> Open in Gmail
              <span className="sr-only"> (opens a new tab)</span>
            </a>
          )}
        </div>

        <div className="flex flex-col gap-2 p-[18px]">
          {others
            .filter((m) => m.sentAt <= email.sentAt)
            .map((m) => (
              <FoldedMessage key={m.id} email={m} />
            ))}
          <div className="rounded-[12px] border border-crm-line p-3.5">
            <EmailMessage
              email={email}
              terms={terms}
              chip={chip}
              html={html}
              actions={
                <div className="flex flex-wrap gap-2">
                  <ButtonLink href={`${href("reply")}#composer`} tone="outline" small>
                    <Reply aria-hidden="true" className="size-4" /> Reply
                  </ButtonLink>
                  <ButtonLink href={`${href("forward")}#composer`} tone="outline" small>
                    <Forward aria-hidden="true" className="size-4" /> Forward
                  </ButtonLink>
                </div>
              }
            />
            {email.status === "failed" && (
              <p role="alert" className="mt-2 text-xs font-semibold text-crm-red">
                Not sent: {email.error}
              </p>
            )}
          </div>
          {others
            .filter((m) => m.sentAt > email.sentAt)
            .map((m) => (
              <FoldedMessage key={m.id} email={m} />
            ))}
        </div>
      </Card>

      {note}

      {compose && r && (
        <Card id="composer" className="scroll-mt-24 p-[18px]" aria-labelledby="composer-heading">
          <div className="mb-2 flex items-center justify-between gap-2">
            <h2 id="composer-heading" className="font-display text-base font-bold text-crm-navy">
              {compose === "forward" ? "Forward" : compose === "all" ? "Reply all" : "Reply"}
            </h2>
            <Link href={href()} scroll={false} className="text-[13px] font-semibold">
              Cancel
            </Link>
          </div>
          <CrmForm
            action={replyEmailAction}
            submitLabel={compose === "forward" ? "Forward" : "Send reply"}
            pendingLabel="Sending…"
            resetOnSuccess
          >
            <input type="hidden" name="emailId" value={email.id} />
            {compose === "forward" && <input type="hidden" name="mode" value="forward" />}
            <div className="grid gap-2.5">
              <label className="block">
                <span className={field.label}>To</span>
                <input
                  name="to"
                  defaultValue={r.to}
                  required
                  placeholder={compose === "forward" ? "colleague@exinovia.com" : undefined}
                  className={field.input}
                />
              </label>
              {(compose === "all" || compose === "forward") && (
                <label className="block">
                  <span className={field.label}>Cc</span>
                  <input name="cc" defaultValue={r.cc} className={field.input} />
                </label>
              )}
              <label className="block">
                <span className={field.label}>Message</span>
                <textarea name="text" rows={6} className={field.textarea} />
              </label>
            </div>
            <p className={field.hint}>
              {compose === "forward"
                ? "The original message is added below yours. Attachments are not forwarded."
                : "Sent in the same thread"}
              {sentFrom ? `, from ${sentFrom}` : ""}.
            </p>
          </CrmForm>
        </Card>
      )}
    </div>
  );
}
