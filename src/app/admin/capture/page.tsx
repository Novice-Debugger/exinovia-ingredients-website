import type { Metadata } from "next";
import Link from "next/link";
import { ActionButton } from "@/components/crm/crm-form";
import { Attachments, Avatar, Highlighted } from "@/components/crm/email-view";
import { RegisterPanel } from "@/components/crm/register-panel";
import { btn, Card, Chip, PageHeader } from "@/components/crm/ui";
import { getDb } from "@/lib/admin/db";
import { requireUser } from "@/lib/admin/session";
import { catalogLookup } from "@/lib/crm/catalog";
import { dateTime } from "@/lib/crm/dates";
import { getEmail, ownAddresses } from "@/lib/crm/emails";
import { teamMembers } from "@/lib/crm/enquiries";
import { registerDefaults } from "@/lib/crm/register-defaults";
import { getSettings } from "@/lib/crm/settings";
import { cn } from "@/lib/utils";
import { discardCaptureAction } from "../email/actions";
import { CaptureUpload } from "./upload";

export const metadata: Metadata = { title: "Capture from email" };

export default async function CapturePage({ searchParams }: PageProps<"/admin/capture">) {
  const user = await requireUser();
  const params = await searchParams;
  const db = await getDb();
  const email = typeof params.email === "string" ? await getEmail(db, params.email) : undefined;
  const [settings, team, own] = await Promise.all([
    getSettings(db),
    teamMembers(db),
    ownAddresses(db),
  ]);
  const defaults =
    email && !email.enquiryId
      ? await registerDefaults(db, email, settings, catalogLookup(), own)
      : undefined;
  const step = defaults ? 2 : 1;
  const terms = email?.reading.enquiry?.highlights ?? [];

  return (
    <>
      <PageHeader
        title="Capture from email"
        description="Turn any email or email chain into a registered enquiry. The enquiry code is generated only when you register it."
      />
      <ol className="flex flex-wrap gap-2 text-xs font-semibold">
        {["1 · Add email", "2 · Check details", "3 · Register enquiry"].map((s, i) => (
          <li
            key={s}
            aria-current={i + 1 === step ? "step" : undefined}
            className={cn(
              "rounded-full border px-3 py-1",
              i + 1 === step
                ? "border-crm-navy bg-crm-navy text-white"
                : i + 1 < step
                  ? "border-crm-green-soft bg-crm-green-soft text-crm-green"
                  : "border-crm-line bg-canvas text-crm-body",
            )}
          >
            {s}
          </li>
        ))}
      </ol>

      <CaptureUpload />

      {email?.enquiryId && (
        <Card className="p-[18px] text-sm">
          This email is already on{" "}
          <Link
            href={`/admin/enquiries/${email.enquiryReference}`}
            className="font-semibold text-primary"
          >
            {email.enquiryReference}
          </Link>
          .
        </Card>
      )}

      {email && defaults && (
        <div className="grid gap-5 crm:grid-cols-[minmax(0,0.85fr)_minmax(0,1.15fr)] crm:items-start">
          <Card className="p-[18px]" aria-labelledby="thread-heading">
            <h2
              id="thread-heading"
              className="font-display text-base font-bold break-words text-crm-navy"
            >
              {email.origin === "paste"
                ? "Pasted email"
                : `Thread read from “${email.subject || "email"}”`}
            </h2>
            <Chip className="mt-1.5">
              {defaults.parts?.length ?? 1} {defaults.parts?.length === 1 ? "message" : "messages"}
            </Chip>
            <div className="mt-3 rounded-[10px] bg-crm-head px-3 py-2">
              <p className="text-[13.5px] font-semibold break-words text-crm-navy">
                {email.subject || "(no subject)"}
              </p>
              <p className="text-xs text-crm-muted">
                Conversation · {defaults.parts?.length ?? 1}{" "}
                {defaults.parts?.length === 1 ? "message" : "messages"} · latest first
              </p>
            </div>
            <input type="hidden" name="partsShown" value="yes" form="register-form" />
            <ul className="mt-3 flex flex-col gap-2">
              {(defaults.parts ?? []).map((part, i) => (
                <li key={i} className="flex items-start gap-2.5">
                  <input
                    type="checkbox"
                    name="part"
                    value={i}
                    defaultChecked
                    form="register-form"
                    aria-label={`Keep the message from ${part.ours ? "you" : part.from}`}
                    className="mt-3 size-[18px] shrink-0 accent-primary"
                  />
                  <div className="min-w-0 flex-1 rounded-[12px] border border-crm-line p-3 text-[13px]">
                    <div className="flex items-start gap-2.5">
                      <Avatar name={part.from} tone={part.ours ? "navy" : "blue"} small />
                      <div className="min-w-0">
                        <b className="block break-words text-ink">
                          {part.ours ? `You · ${part.from}` : part.from}
                        </b>
                        {part.date && (
                          <span className="text-xs text-crm-muted">{partDate(part.date)}</span>
                        )}
                      </div>
                    </div>
                    {i === 0 && email.attachments.length > 0 && (
                      <div className="mt-2">
                        <Attachments email={email} />
                      </div>
                    )}
                    <p className="mt-2 break-words whitespace-pre-wrap text-crm-body">
                      <Highlighted text={part.text.slice(0, 6000)} terms={part.ours ? [] : terms} />
                    </p>
                  </div>
                </li>
              ))}
            </ul>
            <p className="mt-3 text-xs text-crm-muted">
              Untick a message to leave it out. All ticked messages are saved on the enquiry&apos;s
              email tab.
            </p>
          </Card>

          <Card className="p-[18px]" aria-labelledby="capture-heading">
            <div className="mb-3 flex items-center justify-between gap-2">
              <h2 id="capture-heading" className="font-display text-base font-bold text-crm-navy">
                Capture as enquiry
              </h2>
              <Chip tone="amber">Auto-filled · check</Chip>
            </div>
            <RegisterPanel defaults={defaults} team={team} ownerId={user.id} />
            <div className="mt-3 border-t border-crm-row pt-3">
              <ActionButton
                action={discardCaptureAction}
                fields={{ emailId: email.id }}
                className={cn(btn.base, btn.quiet, btn.small)}
              >
                Discard this capture
              </ActionButton>
            </div>
          </Card>
        </div>
      )}
    </>
  );
}

/** Thread parts carry the date as text (ISO from a parsed header, or as written in a quoted reply). */
function partDate(value: string): string {
  const date = /^\d{4}-\d{2}-\d{2}T/.test(value) ? new Date(value) : null;
  return date && !Number.isNaN(date.getTime()) ? dateTime(date) : value;
}
