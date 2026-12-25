"use client";

import { Upload } from "lucide-react";
import { useRef, useState, type DragEvent } from "react";
import { captureAction } from "@/app/admin/email/actions";
import { CrmForm } from "@/components/crm/crm-form";
import { btn, field } from "@/components/crm/ui";
import { cn } from "@/lib/utils";

/** Drop or choose a .msg / .eml file, or paste the email text. */
export function CaptureUpload() {
  const input = useRef<HTMLInputElement>(null);
  const [name, setName] = useState("");
  const [paste, setPaste] = useState(false);
  const [over, setOver] = useState(false);
  const drop = (event: DragEvent) => {
    event.preventDefault();
    setOver(false);
    const file = event.dataTransfer.files[0];
    if (!file || !input.current) return;
    const transfer = new DataTransfer();
    transfer.items.add(file);
    input.current.files = transfer.files;
    setName(file.name);
  };
  return (
    <CrmForm action={captureAction} submitLabel="Read email" pendingLabel="Reading…">
      <div
        onDragOver={(e) => {
          e.preventDefault();
          setOver(true);
        }}
        onDragLeave={() => setOver(false)}
        onDrop={drop}
        className={cn(
          "flex flex-wrap items-center gap-4 rounded-[14px] border-2 border-dashed border-accent/60 bg-crm-teal-soft/50 p-4 sm:p-5",
          over && "border-primary bg-crm-blue-soft",
        )}
      >
        <span className="flex size-11 items-center justify-center rounded-[10px] bg-canvas text-primary">
          <Upload aria-hidden="true" className="size-5" />
        </span>
        <div className="min-w-[200px] flex-1">
          <p className="font-bold text-ink">Drop an email or a whole thread</p>
          <p className="text-[13px] text-crm-muted">
            .msg or .eml from Outlook or Gmail (up to 4 MB), a forwarded chain, or paste the email
            text.
          </p>
          {name && <p className="mt-1 text-[13px] font-semibold text-crm-teal">Chosen: {name}</p>}
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setPaste(!paste)}
            className={cn(btn.base, btn.outline)}
            aria-expanded={paste}
          >
            Paste text
          </button>
          <label className={cn(btn.base, btn.primary, "cursor-pointer")}>
            Choose file
            <input
              ref={input}
              type="file"
              name="file"
              accept=".msg,.eml,.txt,message/rfc822,application/vnd.ms-outlook"
              className="sr-only"
              onChange={(e) => setName(e.target.files?.[0]?.name ?? "")}
            />
          </label>
        </div>
      </div>
      {paste && (
        <label className="mt-3 block">
          <span className={field.label}>
            Email text (with From:, Subject: and Date: lines if you have them)
          </span>
          <textarea name="pasted" rows={10} className={field.textarea} />
        </label>
      )}
    </CrmForm>
  );
}
