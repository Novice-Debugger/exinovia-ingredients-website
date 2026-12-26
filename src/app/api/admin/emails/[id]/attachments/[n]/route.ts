import { getDb } from "@/lib/admin/db";
import { apiUser } from "@/lib/admin/session";
import { getEmail } from "@/lib/crm/emails";
import { accessToken, gmailRaw, googleConfig } from "@/lib/crm/google";
import { parseEml } from "@/lib/crm/mail/parse";

/**
 * Downloads one attachment of an email that came from Gmail. The CRM keeps only attachment names,
 * so the message is fetched from Gmail again. Always sent as a download, never shown in the page.
 */
export async function GET(_: Request, ctx: RouteContext<"/api/admin/emails/[id]/attachments/[n]">) {
  if (!(await apiUser())) return new Response("Sign in again.", { status: 401 });
  const { id, n } = await ctx.params;
  const index = Number(n);
  if (!/^\d{1,18}$/.test(id) || !Number.isInteger(index) || index < 0)
    return new Response("Not found.", { status: 404 });
  const db = await getDb();
  const email = await getEmail(db, id);
  const config = googleConfig();
  if (!email || email.origin !== "gmail" || !email.accountId || !email.externalId || !config)
    return new Response("This attachment is not available to download.", { status: 404 });
  try {
    const token = await accessToken(db, config, email.accountId);
    const raw = await gmailRaw(token, email.externalId);
    const message = await parseEml(raw.bytes);
    const file = message.attachments[index];
    if (!file?.content) return new Response("Attachment not found.", { status: 404 });
    const name = file.name.replace(/[^\w.\- ()]+/g, "_").slice(0, 120) || "attachment";
    return new Response(Buffer.from(file.content), {
      headers: {
        "Content-Type": "application/octet-stream",
        "Content-Disposition": `attachment; filename="${name}"; filename*=UTF-8''${encodeURIComponent(file.name)}`,
        "X-Content-Type-Options": "nosniff",
        "Cache-Control": "no-store",
      },
    });
  } catch {
    return new Response("Gmail could not send the attachment. Try again.", { status: 502 });
  }
}
