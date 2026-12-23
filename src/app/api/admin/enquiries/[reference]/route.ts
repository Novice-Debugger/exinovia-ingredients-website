import { NextResponse } from "next/server";
import { z } from "zod";
import { enquiryStatuses } from "@/config/enquiries";
import { apiUser } from "@/lib/admin/session";
import { getEnquiryStore } from "@/lib/enquiry/store";

const updateSchema = z
  .object({
    status: z.enum(enquiryStatuses.map((s) => s.id) as [string, ...string[]]).optional(),
    note: z.string().trim().max(4000).optional(),
  })
  .refine((data) => data.status || data.note, "Provide a status or a note")
  .refine(
    (data) => data.status !== "closed" || !!data.note,
    "Record a reason when closing an enquiry",
  );

/** Inbox updates: change status and/or add an internal note, recorded under the signed-in user. */
export async function PATCH(
  request: Request,
  context: RouteContext<"/api/admin/enquiries/[reference]">,
) {
  const user = await apiUser();
  if (!user) return NextResponse.json({ ok: false, message: "Sign in again." }, { status: 401 });
  const { reference } = await context.params;
  const parsed = updateSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json(
      { ok: false, message: parsed.error.issues[0]?.message ?? "Invalid update" },
      { status: 400 },
    );
  }
  const actor = user.name;
  const store = getEnquiryStore();
  const { status, note } = parsed.data;
  const found = status
    ? await store.updateStatus(
        reference,
        status as (typeof enquiryStatuses)[number]["id"],
        note,
        actor,
      )
    : await store.addNote(reference, note!, actor);
  if (!found)
    return NextResponse.json({ ok: false, message: "Enquiry not found" }, { status: 404 });
  return NextResponse.json({ ok: true });
}
