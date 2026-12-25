import { cn } from "@/lib/utils";

/** Coloured label for where a supplier stands on a request for quotation. */
export function RfqStatusBadge({ status, label }: { status: string; label: string }) {
  return (
    <span
      className={cn(
        "shrink-0 rounded-full px-2.5 py-0.5 text-xs font-semibold",
        status === "quoted" && "bg-accent-soft text-accent-strong",
        status === "replied" && "bg-ice text-primary",
        status === "sent" && "bg-crm-head text-ink",
        (status === "queued" || status === "sending") && "bg-crm-head text-crm-muted",
        status === "declined" && "bg-crm-head text-crm-muted",
        status === "failed" && "bg-danger-soft text-danger",
      )}
    >
      {label}
    </span>
  );
}
