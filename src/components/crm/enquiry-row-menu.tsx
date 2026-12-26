"use client";

import { MoreHorizontal } from "lucide-react";
import Link from "next/link";
import { startTransition, useActionState, useEffect, useRef, useState } from "react";
import { deleteEnquiryAction, restoreEnquiryAction } from "@/app/admin/enquiries/actions";
import type { FormState } from "@/components/admin/action-form";
import { useAnchoredPosition } from "./floating";
import { announce } from "./toast";

const item =
  "block w-full rounded-[6px] px-3 py-2 text-left text-[13px] font-semibold text-crm-body hover:bg-crm-hover hover:no-underline";

/** More: add note, open and edit, history, and delete (or restore a deleted enquiry). */
export function RowMenu({
  enquiryId,
  reference,
  deleted,
}: {
  enquiryId: string;
  reference: string;
  deleted: boolean;
}) {
  const ref = useRef<HTMLDetailsElement>(null);
  const [open, setOpen] = useState(false);
  // Placed against the window, so the menu is never cut off by the scrolling table.
  const { anchorRef, panelRef, style } = useAnchoredPosition<HTMLElement, HTMLDivElement>(open, {
    width: 192,
    align: "right",
    zIndex: 70,
  });
  const [state, formAction, pending] = useActionState(async (prev: FormState, data: FormData) => {
    const result = await (deleted ? restoreEnquiryAction : deleteEnquiryAction)(prev, data);
    if (result.message) announce(result.message);
    return result;
  }, {});
  useEffect(() => {
    if (state.ok && ref.current) ref.current.open = false;
  }, [state]);
  // Close when focus or a click leaves the menu.
  useEffect(() => {
    const close = (event: Event) => {
      const node = ref.current;
      if (node?.open && !node.contains(event.target as Node)) node.open = false;
    };
    document.addEventListener("click", close);
    document.addEventListener("focusin", close);
    return () => {
      document.removeEventListener("click", close);
      document.removeEventListener("focusin", close);
    };
  }, []);
  return (
    <details
      ref={ref}
      className="relative"
      data-enquiry={enquiryId}
      onToggle={(event) => setOpen(event.currentTarget.open)}
      onKeyDown={(event) => {
        if (event.key === "Escape" && ref.current?.open) {
          ref.current.open = false;
          ref.current.querySelector("summary")?.focus();
        }
      }}
    >
      <summary
        ref={anchorRef}
        className="inline-flex size-8 cursor-pointer list-none items-center justify-center rounded-[8px] text-crm-muted hover:bg-crm-hover hover:text-primary [&::-webkit-details-marker]:hidden"
        aria-label={`More for ${reference}`}
        title="More"
      >
        <MoreHorizontal aria-hidden="true" className="size-4" />
      </summary>
      <div
        ref={panelRef}
        style={style}
        className="rounded-[10px] border border-crm-line bg-canvas p-1 shadow-lg"
      >
        {!deleted && (
          <>
            <Link href={`/admin/enquiries/${reference}#note`} className={item}>
              Add note
            </Link>
            <Link href={`/admin/enquiries/${reference}`} className={item}>
              Open and edit
            </Link>
            <Link href={`/admin/enquiries/${reference}?view=all`} className={item}>
              History
            </Link>
          </>
        )}
        <form
          method="post"
          onSubmit={(event) => {
            event.preventDefault();
            if (
              !deleted &&
              !window.confirm(
                `Delete ${reference}? It moves to the Deleted tab and can be restored from there.`,
              )
            )
              return;
            const data = new FormData(event.currentTarget);
            startTransition(() => formAction(data));
          }}
        >
          <input type="hidden" name="reference" value={reference} />
          <button
            type="submit"
            disabled={pending}
            className={`${item} ${deleted ? "text-primary" : "text-crm-red"}`}
          >
            {pending ? "Working…" : deleted ? "Restore" : "Delete"}
          </button>
        </form>
        {state.message && !state.ok && (
          <p role="alert" className="px-3 py-1 text-xs text-crm-red">
            {state.message}
          </p>
        )}
      </div>
    </details>
  );
}
