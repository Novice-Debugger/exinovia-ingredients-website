"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { controlStyles } from "@/components/ui/form-controls";
import { enquiryStatuses } from "@/config/enquiries";

/** Change an enquiry's status and/or add an internal note (closing requires a reason). */
export function StatusForm({ reference, status }: { reference: string; status: string }) {
  const router = useRouter();
  const [nextStatus, setNextStatus] = useState(status);
  const [note, setNote] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function save(event: React.FormEvent) {
    event.preventDefault();
    setSaving(true);
    setError(null);
    const response = await fetch(`/api/admin/enquiries/${reference}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        status: nextStatus !== status ? nextStatus : undefined,
        note: note.trim() || undefined,
      }),
    }).catch(() => null);
    setSaving(false);
    if (!response) return setError("Could not reach the server. Try again.");
    const result = (await response
      .json()
      .catch(() => ({ ok: false, message: "Unexpected response" }))) as {
      ok: boolean;
      message?: string;
    };
    if (!result.ok) return setError(result.message ?? "Update failed");
    setNote("");
    router.refresh();
  }

  return (
    <form onSubmit={save} className="space-y-3">
      <label className="block text-sm font-medium text-ink" htmlFor="status">
        Status
      </label>
      <select
        id="status"
        value={nextStatus}
        onChange={(e) => setNextStatus(e.target.value)}
        className={controlStyles(false, "h-10 w-full")}
      >
        {enquiryStatuses.map((s) => (
          <option key={s.id} value={s.id}>
            {s.label}
          </option>
        ))}
      </select>
      <label className="block text-sm font-medium text-ink" htmlFor="note">
        Internal note{" "}
        {nextStatus === "closed" && nextStatus !== status && (
          <span className="text-danger">(reason required)</span>
        )}
      </label>
      <textarea
        id="note"
        rows={3}
        value={note}
        maxLength={4000}
        onChange={(e) => setNote(e.target.value)}
        className={controlStyles(false, "w-full py-2")}
        placeholder="Visible only in the inbox"
      />
      {error && <p className="text-sm text-danger">{error}</p>}
      <Button type="submit" size="sm" disabled={saving || (nextStatus === status && !note.trim())}>
        {saving ? "Saving…" : "Save"}
      </Button>
    </form>
  );
}
