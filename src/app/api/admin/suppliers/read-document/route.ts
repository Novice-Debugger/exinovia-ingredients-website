import { getDb } from "@/lib/admin/db";
import { apiUser } from "@/lib/admin/session";
import {
  claudeConfigured,
  ClaudeReadError,
  readableFile,
  readDocumentWithClaude,
  readDocumentWithRules,
} from "@/lib/crm/claude";
import { getSettings } from "@/lib/crm/settings";
import { checkDocument } from "@/lib/crm/supplier-documents";

export const maxDuration = 60;

const MAX_FILE = 4 * 1024 * 1024;

/**
 * Reads one supplier document (portfolio, price list or catalogue) and lists the ingredients in it,
 * checked against the Ingredients list. Nothing is saved: the page shows them for review.
 */
export async function POST(request: Request) {
  if (!(await apiUser())) return Response.json({ error: "Sign in again." }, { status: 401 });
  let file: FormDataEntryValue | null;
  try {
    file = (await request.formData()).get("file");
  } catch {
    return Response.json({ error: "The file could not be read. Try again." }, { status: 400 });
  }
  if (!(file instanceof File) || file.size === 0)
    return Response.json({ error: "Choose a file." }, { status: 400 });
  if (file.size > MAX_FILE)
    return Response.json(
      { error: `${file.name} is larger than 4 MB. Save a smaller copy or split it.` },
      { status: 413 },
    );
  if (!readableFile(file.name))
    return Response.json(
      { error: `${file.name}: use a PDF, Excel, CSV, Word (.docx) or photo file.` },
      { status: 415 },
    );
  const input = {
    name: file.name.slice(0, 200),
    type: file.type,
    content: new Uint8Array(await file.arrayBuffer()),
  };
  const db = await getDb();
  try {
    const reading = claudeConfigured()
      ? await readDocumentWithClaude(input, { model: (await getSettings(db)).claudeModel })
      : readDocumentWithRules(input);
    return Response.json(await checkDocument(db, reading));
  } catch (error) {
    if (error instanceof ClaudeReadError)
      return Response.json({ error: `${file.name}: ${error.message}` }, { status: 502 });
    console.error("[crm] document reading failed", error);
    return Response.json({ error: `${file.name} could not be read. Try again.` }, { status: 500 });
  }
}
