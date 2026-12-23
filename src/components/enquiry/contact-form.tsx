"use client";

import { contactPage } from "@content/pages/enquiry-contact";
import { LoaderCircle } from "lucide-react";
import Link from "next/link";
import { useEffect, useId, useRef, useState, type FormEvent } from "react";
import { HoneypotField } from "@/components/forms/form-fields";
import { useSubmission } from "@/components/forms/use-submission";
import { Icon } from "@/components/ui/icon";
import { enquiryKinds, HONEYPOT_FIELD } from "@/config/enquiries";
import { enquiryLink } from "@/config/navigation";
import { buildEnquirySchema } from "@/lib/enquiry/schema";
import { issuesToFieldErrors } from "@/lib/forms/fields";
import { cn } from "@/lib/utils";
import {
  ConsentField,
  focusFirstInvalid,
  PrivacyNote,
  SelectField,
  SubmissionAlert,
  TextAreaField,
  TextField,
  withDialCode,
} from "./form-parts";
import { newSubmissionId } from "./line-state";

const kind = enquiryKinds.contact;
const copy = contactPage.form;

function optionsOf(name: string): string[] {
  const field = kind.fields.find((f) => f.name === name);
  return field && "options" in field ? field.options : [];
}
const topics = optionsOf("topic");
const consentText = optionsOf("consent")[0]!;
const messageField = kind.fields.find((f) => f.name === "message")!;

const emptyContact = { name: "", organisation: "", email: "", phone: "" };

/** "Send us a message" on the contact page: general questions, not quotations. */
export function ContactForm({ className }: { className?: string }) {
  const id = `contact-${useId().replace(/:/g, "")}`;
  const formRef = useRef<HTMLFormElement>(null);
  const doneRef = useRef<HTMLHeadingElement>(null);
  const submissionId = useRef("");
  const [contact, setContact] = useState(emptyContact);
  const [topic, setTopic] = useState(topics[0] ?? "");
  const [message, setMessage] = useState("");
  const [consent, setConsent] = useState(false);
  const [honeypot, setHoneypot] = useState("");
  const submission = useSubmission(`/api/enquiries/${kind.id}`);
  const { status, fieldErrors, setFieldErrors, reference, submit, reset } = submission;
  const errorCount = Object.keys(fieldErrors).length;

  useEffect(() => {
    if (status === "success") doneRef.current?.focus();
  }, [status]);

  const setContactField = (name: keyof typeof emptyContact, value: string) =>
    setContact((previous) => ({ ...previous, [name]: value }));

  async function onSubmit(event: FormEvent) {
    event.preventDefault();
    if (!submissionId.current) submissionId.current = newSubmissionId();
    const payload = {
      submissionId: submissionId.current,
      contact: { ...contact, phone: withDialCode(contact.phone) ?? "" },
      fields: { topic, message, consent: consent ? consentText : "" },
      sourcePath: window.location.pathname,
      [HONEYPOT_FIELD]: honeypot,
    };
    const check = buildEnquirySchema(kind, { hasProduct: false }).safeParse(payload);
    if (!check.success) {
      setFieldErrors(issuesToFieldErrors(check.error.issues));
      focusFirstInvalid(formRef.current);
      return;
    }
    const result = await submit(payload);
    if (result && !result.ok && result.fieldErrors) focusFirstInvalid(formRef.current);
  }

  function startAgain() {
    reset();
    submissionId.current = "";
    setContact(emptyContact);
    setTopic(topics[0] ?? "");
    setMessage("");
    setConsent(false);
  }

  const card = cn(
    "rounded-[24px] border border-line bg-canvas p-5 shadow-[0_24px_50px_-36px_rgb(12_30_60/0.5)] md:p-8",
    className,
  );

  if (status === "success") {
    return (
      <section aria-labelledby={`${id}-done`} className={cn(card, "text-center")}>
        <span
          aria-hidden="true"
          className="mx-auto flex size-16 items-center justify-center rounded-full bg-primary text-white shadow-[0_0_0_10px_rgb(33_168_193/0.15)]"
        >
          <Icon name="check" strokeWidth={2.4} className="size-7" />
        </span>
        <h2
          id={`${id}-done`}
          ref={doneRef}
          tabIndex={-1}
          className="mt-5 text-2xl font-bold text-primary outline-none sm:text-[26px]"
        >
          {copy.doneTitle}
        </h2>
        <p className="mx-auto mt-2.5 max-w-[460px] text-[15px] leading-[1.6] text-ink-muted">
          {reference && (
            <>
              Reference <b className="font-bold text-ink">{reference}</b>.{" "}
            </>
          )}
          A copy has been sent to your email. {copy.doneBody}
        </p>
        <button
          type="button"
          onClick={startAgain}
          className="mt-5 inline-flex h-11 items-center justify-center rounded-full border-[1.5px] border-line-strong px-5 text-[15px] font-semibold text-primary hover:border-primary hover:bg-frost"
        >
          {copy.another}
        </button>
      </section>
    );
  }

  return (
    <form
      ref={formRef}
      onSubmit={onSubmit}
      noValidate
      aria-labelledby={`${id}-title`}
      className={cn(card, "relative")}
    >
      <h2 id={`${id}-title`} className="text-[22px] font-bold text-primary md:text-[26px]">
        {copy.title}
      </h2>
      <p className="mt-1.5 text-[14.5px] leading-normal text-ink-subtle">
        {copy.intro}{" "}
        <Link
          href={enquiryLink.href}
          className="font-semibold text-teal-text underline underline-offset-2"
        >
          {copy.introLink}
        </Link>
        .
      </p>
      <p className="sr-only" role="status">
        {errorCount > 0 &&
          `${errorCount} ${errorCount === 1 ? "field needs" : "fields need"} your attention.`}
      </p>

      <div className="mt-[22px] grid gap-4 md:grid-cols-2">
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
          optional
          autoComplete="organization"
          placeholder="Company or brand name"
          maxLength={200}
          value={contact.organisation}
          onChange={(event) => setContactField("organisation", event.target.value)}
          error={fieldErrors["contact.organisation"]}
        />
        <TextField
          id={`${id}-email`}
          label="Email"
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
          optional
          dialCode
          type="tel"
          autoComplete="tel-national"
          placeholder="98765 43210"
          maxLength={20}
          value={contact.phone}
          onChange={(event) => setContactField("phone", event.target.value)}
          error={fieldErrors["contact.phone"]}
        />
        <SelectField
          id={`${id}-topic`}
          className="md:col-span-2"
          label="Topic"
          required
          options={topics}
          value={topic}
          onChange={(event) => setTopic(event.target.value)}
          error={fieldErrors["fields.topic"]}
        />
        <TextAreaField
          id={`${id}-message`}
          className="md:col-span-2"
          label={messageField.label}
          required
          rows={4}
          fieldHeight={130}
          maxLength={2000}
          placeholder={messageField.placeholder}
          value={message}
          onChange={(event) => setMessage(event.target.value)}
          error={fieldErrors["fields.message"]}
        />
      </div>
      <ConsentField
        id={`${id}-consent`}
        className="mt-4"
        text={consentText}
        checked={consent}
        onChange={setConsent}
        error={fieldErrors["fields.consent"]}
      />
      <HoneypotField value={honeypot} onChange={setHoneypot} />
      <div className="mt-4 empty:hidden">
        <SubmissionAlert status={status} message={submission.message} fieldErrors={fieldErrors} />
      </div>
      <div className="mt-5 flex flex-col-reverse gap-3 md:flex-row md:items-center md:justify-between md:gap-4">
        <PrivacyNote>{copy.privacyNote}</PrivacyNote>
        <button
          type="submit"
          disabled={status === "submitting"}
          className="inline-flex h-[52px] shrink-0 items-center justify-center gap-2 rounded-[14px] bg-primary px-7 text-[15.5px] font-bold text-white transition-colors hover:bg-primary-hover disabled:opacity-70 md:rounded-full"
        >
          {status === "submitting" && (
            <LoaderCircle className="size-5 animate-spin" aria-hidden="true" />
          )}
          {status === "uncertain" ? "Send again" : kind.submitLabel}
          {status !== "submitting" && (
            <Icon name="arrow-right" strokeWidth={2} className="size-4" />
          )}
        </button>
      </div>
    </form>
  );
}
