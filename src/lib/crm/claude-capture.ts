import { sql, type Db } from "@/lib/admin/db";
import { fillSupplierFrom, findCompanyMatches, supplierProbe, type CompanyMatch } from "./contacts";
import type { ResolvedIngredient } from "@/lib/admin/ingredient-match";
import { getIngredientMatcher } from "@/lib/admin/supplier-query";
import { addSupplierIngredient, createSupplier, type SupplierInput } from "@/lib/admin/suppliers";
import {
  claudeConfigured,
  ClaudeReadError,
  countRead,
  readEmailWithClaude,
  type ClaudeCall,
  type ClaudeField,
  type ClaudeReading,
  type FileInput,
} from "./claude";
import { catalogLookup } from "./catalog";
import { productInput } from "./enquiries";
import { quantityUnits } from "./values";
import { dismissEmail, getEmail, linkEmailToSupplier, ownAddresses, type CrmEmail } from "./emails";
import { accessToken, gmailRaw, googleConfig } from "./google";
import { parseEml } from "./mail/parse";
import { registerFromEmail } from "./register";
import { registerDefaults } from "./register-defaults";
import type { CrmSettings } from "./settings";

/**
 * Claude capture in the CRM: reading potential emails (on arrival, or with "Read again"),
 * the rule-based stand-in when Claude is not set up, accepting one email or a batch, and the
 * month's figures.
 */

/* ---------- The rule-based stand-in ---------- */

/** The rule-based reading in the same shape as Claude's, so the page works without a key. */
export function rulesReading(email: CrmEmail, enabled: readonly ClaudeField[]): ClaudeReading {
  const r = email.reading;
  const kind = r.senderKind ?? "buyer";
  const forwarded = Boolean(r.forward?.forwarded && r.forward.original?.email);
  const type: ClaudeReading["type"] = r.automated
    ? "not_enquiry"
    : kind === "buyer"
      ? forwarded
        ? "buyer_reference"
        : "buyer_fresh"
      : kind;
  const on = (f: ClaudeField) => enabled.includes(f);
  const fields: ClaudeReading["fields"] = {};
  const put = (id: ClaudeField, value: string | undefined) => {
    if (!on(id)) return;
    const v = (value ?? "").trim();
    fields[id] = { value: v, confidence: v ? "check" : "missing" };
  };
  const isBuyer = type === "buyer_fresh" || type === "buyer_reference";
  const products = isBuyer
    ? (r.enquiry?.products ?? []).map((p) => ({
        name: p.name,
        cas: p.cas,
        grade: p.grade,
        quantity: p.quantity ?? null,
        unit: p.unit,
        sample: p.sample,
        confidence: "check" as const,
      }))
    : [];
  if (isBuyer) {
    put("company", forwarded ? "" : r.company?.company);
    put("poc", r.contact?.name || email.fromName);
    put("designation", "");
    put("email", r.contact?.email || email.fromEmail);
    put("phone", forwarded ? "" : r.company?.phone);
    put("city", r.enquiry?.deliverTo || r.company?.city);
    put("documents", r.enquiry?.wantsCoa ? "COA" : "");
    put("deliveryDate", "");
    put("targetPrice", "");
    if (on("enquiryType"))
      fields.enquiryType = { value: forwarded ? "reference" : "fresh", confidence: "check" };
    put("referrer", forwarded ? r.company?.company || email.fromName : "");
  }
  const what = products.map((p) =>
    [p.name, p.quantity !== null ? `${p.quantity} ${p.unit}` : ""].filter(Boolean).join(" "),
  );
  const summary =
    type === "not_enquiry"
      ? "Automated email · nothing to add"
      : isBuyer
        ? what.length
          ? `${what.join(", ")}${r.enquiry?.deliverTo ? ` · delivery ${r.enquiry.deliverTo}` : ""}`
          : "Looks like an enquiry · no product found by the rules"
        : `${kind === "manufacturer" ? "Manufacturer" : "Supplier"}${r.company?.city ? ` in ${r.company.city}` : ""}${r.priceList?.length ? ` · ${r.priceList.length} products in the attached list` : ""}`;
  return {
    by: "rules",
    readAt: email.sentAt.toISOString(),
    type,
    summary,
    fields,
    products: on("products") ? products : [],
    supplier: isBuyer
      ? undefined
      : {
          company: r.company?.company ?? "",
          contact: r.company?.contact || email.fromName,
          email: email.fromEmail,
          phone: r.company?.phone ?? "",
          city: r.company?.city ?? "",
          gstin: r.company?.gstin ?? "",
        },
    ingredients:
      !isBuyer && on("supplierIngredients")
        ? (r.priceList ?? []).map((p) => ({ name: p.name, cas: p.cas, grade: "", pack: "" }))
        : [],
    checks: [],
    attachmentsRead: 0,
    ...(isBuyer ? countRead(fields, products, enabled) : { read: 0, of: 0 }),
  };
}

/** What the Potential page shows for an email: Claude's reading, else the rules'. */
export function readingOf(email: CrmEmail, settings: CrmSettings): ClaudeReading {
  return email.reading.claude ?? rulesReading(email, settings.claudeFields);
}

/* ---------- Reading with Claude ---------- */

const MAX_ATTACHMENT = 8 * 1024 * 1024;

/** Gmail attachments, fetched again (the CRM keeps only their names). */
async function gmailAttachments(db: Db, email: CrmEmail): Promise<FileInput[]> {
  const config = googleConfig();
  if (email.origin !== "gmail" || !email.accountId || !email.externalId || !config) return [];
  try {
    const token = await accessToken(db, config, email.accountId);
    const raw = await gmailRaw(token, email.externalId);
    const message = await parseEml(raw.bytes);
    return message.attachments
      .filter((a) => a.content && a.content.byteLength <= MAX_ATTACHMENT)
      .map((a) => ({ name: a.name, type: a.type, content: a.content! }));
  } catch {
    return [];
  }
}

async function saveReading(db: Db, emailId: string, patch: Record<string, unknown>) {
  await db.query(sql`
    UPDATE emails SET reading = (coalesce(reading, '{}'::jsonb) - 'claudeClaim') || ${JSON.stringify(patch)}::jsonb
    WHERE id = ${emailId}`);
}

/**
 * Reads one email with Claude now and saves the result. Attachments are read when the setting is
 * on: the given files (an uploaded email), or the Gmail message fetched again.
 */
export async function readEmailNow(
  db: Db,
  email: CrmEmail,
  settings: CrmSettings,
  options: { attachments?: FileInput[]; call?: ClaudeCall } = {},
): Promise<{ ok: boolean; error?: string; reading?: ClaudeReading }> {
  if (!claudeConfigured() && !options.call)
    return { ok: false, error: "Claude capture is not set up. Add the API key in Settings." };
  const files = settings.claudeAttachments
    ? (options.attachments ?? (email.attachments.length ? await gmailAttachments(db, email) : []))
    : [];
  try {
    const reading = await readEmailWithClaude(
      { ...email, body: email.body },
      files.filter((f) => f.content.byteLength <= MAX_ATTACHMENT),
      { model: settings.claudeModel, fields: settings.claudeFields, call: options.call },
    );
    await saveReading(db, email.id, { claude: reading, claudeError: "" });
    return { ok: true, reading };
  } catch (error) {
    const message =
      error instanceof ClaudeReadError ? error.message : "Claude could not read this email.";
    if (!(error instanceof ClaudeReadError)) console.error("[crm] Claude reading failed", error);
    await saveReading(db, email.id, {
      claudeError: message,
      claudeTries: (email.reading.claudeTries ?? 0) + 1,
    });
    return { ok: false, error: message };
  }
}

/**
 * Reads potential emails that Claude has not read yet (read on arrival), newest first, until the
 * time budget is spent. Each email is claimed first, so two page loads never read the same one.
 */
export async function readPendingEmails(
  db: Db,
  settings: CrmSettings,
  options: { budgetMs?: number; limit?: number; call?: ClaudeCall } = {},
): Promise<number> {
  if (!settings.claudeOnArrival || (!claudeConfigured() && !options.call)) return 0;
  const started = Date.now();
  const budget = options.budgetMs ?? 20_000;
  let done = 0;
  while (done < (options.limit ?? 5) && Date.now() - started < budget) {
    const [row] = await db.query(sql`
      UPDATE emails SET reading = coalesce(reading, '{}'::jsonb) || jsonb_build_object('claudeClaim', now()::text)
      WHERE id = (
        SELECT id FROM emails
        WHERE category = 'potential' AND enquiry_id IS NULL
          AND NOT (coalesce(reading, '{}'::jsonb) ? 'claude')
          AND coalesce((reading->>'claudeTries')::int, 0) < 2
          AND (reading->>'claudeClaim' IS NULL OR (reading->>'claudeClaim')::timestamptz < now() - interval '5 minutes')
          AND created_at > now() - interval '30 days'
        ORDER BY sent_at DESC LIMIT 1
      )
      RETURNING id`);
    if (!row) break;
    const email = await getEmail(db, String(row.id));
    if (!email) break;
    await readEmailNow(db, email, settings, { call: options.call });
    done++;
  }
  return done;
}

/* ---------- Accepting ---------- */

/** Ingredients chosen on the Add supplier page or the email capture panel (JSON). */
export function ingredientsFromForm(data: FormData) {
  try {
    const list = JSON.parse(String(data.get("ingredients") ?? "[]")) as unknown;
    if (!Array.isArray(list)) return [];
    return list
      .filter((x): x is Record<string, unknown> => typeof x === "object" && x !== null)
      .map((x) => ({
        name: String(x.name ?? "")
          .trim()
          .slice(0, 200),
        cas: String(x.cas ?? "")
          .trim()
          .slice(0, 20),
        grade: String(x.grade ?? "")
          .trim()
          .slice(0, 80),
        pack: String(x.pack ?? "")
          .trim()
          .slice(0, 80),
      }))
      .filter((x) => x.name)
      .slice(0, 500);
  } catch {
    return [];
  }
}

const supplierTypeOf = (type: ClaudeReading["type"]) =>
  type === "manufacturer" ? "manufacturer" : "distributor";

/** Adds ingredients to a supplier, matched to the Ingredients list; returns how many were added. */
export async function addIngredientsToSupplier(
  db: Db,
  supplierId: string,
  items: { name: string; cas?: string; grade?: string; pack?: string }[],
  source: string,
  actor: string,
): Promise<number> {
  const matcher = getIngredientMatcher();
  const seen = new Set<string>();
  let added = 0;
  for (const item of items.slice(0, 500)) {
    const resolved: ResolvedIngredient | undefined = matcher.resolve(item.name);
    if (!resolved) continue;
    const grade = (item.grade ?? "").trim().slice(0, 80);
    const key = `${resolved.key}|${grade.toLowerCase()}`;
    if (seen.has(key)) continue;
    seen.add(key);
    await addSupplierIngredient(
      db,
      supplierId,
      resolved,
      {
        grade,
        currency: "INR",
        priceUnit: "kg",
        notes: [item.cas ? `CAS ${item.cas}` : "", item.pack ?? "", source]
          .filter(Boolean)
          .join(" · ")
          .slice(0, 500),
      },
      actor,
    );
    added++;
  }
  return added;
}

export function supplierInput(
  fields: Partial<SupplierInput> & { name: string },
  type: SupplierInput["type"],
): SupplierInput {
  return {
    status: "active",
    contactName: "",
    email: "",
    extraEmails: "",
    phone: "",
    website: "",
    gstin: "",
    address: "",
    city: "",
    state: "",
    country: "India",
    certifications: [],
    paymentTerms: "",
    notes: "",
    ...fields,
    type,
  };
}

export type AcceptResult =
  | { ok: true; kind: "enquiry"; reference: string; ack?: boolean }
  | { ok: true; kind: "supplier"; supplierId: string; ingredients: number }
  | { ok: true; kind: "skipped" }
  | { ok: false; error: string; matches?: CompanyMatch[] };

/** Accepts an email as read: a buyer becomes an enquiry, a supplier is added, others are skipped. */
export async function acceptEmail(
  db: Db,
  email: CrmEmail,
  settings: CrmSettings,
  user: { id: string; name: string; email: string },
  options: { sendAck: boolean; matchDecision?: string },
): Promise<AcceptResult> {
  if (email.enquiryId) return { ok: false, error: `Already on ${email.enquiryReference}.` };
  if (email.category !== "potential") return { ok: false, error: "Already handled." };
  const reading = readingOf(email, settings);
  if (reading.type === "not_enquiry") {
    await dismissEmail(db, email.id, user.name);
    return { ok: true, kind: "skipped" };
  }
  if (reading.type === "supplier" || reading.type === "manufacturer") {
    const s = reading.supplier;
    const name = (s?.company || email.fromName || email.fromEmail).trim().slice(0, 200);
    const gstin = (s?.gstin ?? "").toUpperCase().replace(/\s/g, "");
    const input = supplierInput(
      {
        name,
        contactName: (s?.contact ?? "").slice(0, 200),
        email: (s?.email.includes("@") ? s.email : email.fromEmail).toLowerCase().slice(0, 200),
        phone: (s?.phone ?? "").slice(0, 100),
        city: (s?.city ?? "").slice(0, 100),
        gstin: /^[0-9A-Z]{15}$/.test(gstin) ? gstin : "",
        notes: `Added from the email “${email.subject.slice(0, 120)}”`,
      },
      supplierTypeOf(reading.type),
    );
    // Probably a supplier already here: never added twice without asking.
    const decision = options.matchDecision ?? "";
    let supplierId: string;
    if (decision && decision !== "new") {
      const [known] = await db.query(sql`SELECT id FROM suppliers WHERE id = ${decision}`);
      if (!known) return { ok: false, error: "That supplier is no longer here." };
      supplierId = decision;
      await fillSupplierFrom(db, supplierId, input, user.name);
    } else {
      if (!decision) {
        const matches = await findCompanyMatches(db, "supplier", supplierProbe(input));
        if (matches.length)
          return {
            ok: false,
            error: `may already be here as ${matches[0]!.name} (${matches[0]!.reasons.join(", ")}). Accept it on its own to choose.`,
            matches,
          };
      }
      supplierId = await createSupplier(db, input, user.name);
    }
    const ingredients = await addIngredientsToSupplier(
      db,
      supplierId,
      reading.ingredients,
      `from the email ${email.subject.slice(0, 60)}`,
      user.name,
    );
    await linkEmailToSupplier(db, email.id, supplierId, user.name);
    await markKept(db, email, reading, reading.of);
    return { ok: true, kind: "supplier", supplierId, ingredients };
  }
  const catalog = catalogLookup();
  const d = await registerDefaults(db, email, settings, catalog, await ownAddresses(db));
  if (!d.customer.email && !d.customer.name && !d.customer.organisation)
    return { ok: false, error: "No buyer details were read. Open and edit it." };
  const units = quantityUnits as readonly string[];
  const products = d.products.flatMap((p) => {
    const input = productInput(
      {
        name: p.name.trim().slice(0, 160),
        grade: p.grade.slice(0, 200),
        quantity: p.quantity !== undefined && p.quantity > 0 ? p.quantity : undefined,
        unit: units.includes(p.unit) ? p.unit : "kg",
      },
      catalog,
    );
    if (!input) return [];
    if (p.cas && !input.cas) input.cas = p.cas.slice(0, 20);
    return [input];
  });
  if (products.length === 0) return { ok: false, error: "No product was read. Open and edit it." };
  const result = await registerFromEmail(
    db,
    {
      emailId: email.id,
      type: d.type,
      customer: d.customer,
      referrer: d.type === "reference" && d.referrer.business ? d.referrer : undefined,
      thankReferrer: d.type === "reference" && d.thankDefault,
      deliverTo: d.deliverTo,
      neededBy: d.neededBy ?? "",
      message: d.notes ?? "",
      products,
      ownerId: user.id,
      sendAck: options.sendAck && Boolean(d.customer.email),
      thankReferrerNow: false,
    },
    catalog,
    user,
  );
  if (!result) return { ok: false, error: "This email is no longer here." };
  await markKept(db, email, reading, reading.of);
  return { ok: true, kind: "enquiry", reference: result.reference, ack: result.ack?.ok };
}

/** Records how many of Claude's fields were kept when the email was accepted. */
export async function markKept(db: Db, email: CrmEmail, reading: ClaudeReading, kept: number) {
  if (reading.by !== "claude" || !email.reading.claude) return;
  await db.query(sql`
    UPDATE emails SET reading = jsonb_set(reading, '{claude,kept}', ${JSON.stringify({ kept: Math.min(kept, reading.of), of: reading.of })}::jsonb)
    WHERE id = ${email.id}`);
}

/** Fields kept as Claude read them, after "Open and edit": compares what was registered. */
export function keptFields(
  reading: ClaudeReading,
  saved: {
    company: string;
    poc: string;
    email: string;
    phone: string;
    city: string;
    products: string[];
  },
): number {
  const same = (a: string | undefined, b: string) =>
    (a ?? "").trim().toLowerCase() === b.trim().toLowerCase();
  const checks: [ClaudeField, boolean][] = [
    ["company", same(reading.fields.company?.value, saved.company)],
    ["poc", same(reading.fields.poc?.value, saved.poc)],
    ["email", same(reading.fields.email?.value, saved.email)],
    ["phone", same(reading.fields.phone?.value, saved.phone)],
    ["city", same(reading.fields.city?.value, saved.city)],
    [
      "products",
      reading.products.map((p) => p.name.toLowerCase()).join("|") ===
        saved.products.map((p) => p.toLowerCase()).join("|"),
    ],
  ];
  const changed = checks.filter(
    ([f, ok]) => !ok && (reading.fields[f] !== undefined || f === "products"),
  ).length;
  return Math.max(0, reading.of - changed);
}

/* ---------- The month's figures ---------- */

export async function claudeMonth(db: Db, now = new Date()) {
  const start = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1)).toISOString();
  const [row] = await db.query(sql`
    SELECT
      count(*) FILTER (WHERE reading->'claude'->>'by' = 'claude')::int AS read,
      coalesce(sum((reading->'claude'->'kept'->>'kept')::int), 0)::int AS kept,
      coalesce(sum((reading->'claude'->'kept'->>'of')::int), 0)::int AS of
    FROM emails
    WHERE reading ? 'claude' AND (reading->'claude'->>'readAt')::timestamptz >= ${start}::timestamptz`);
  const read = Number(row?.read ?? 0);
  const of = Number(row?.of ?? 0);
  return { read, keptPct: of > 0 ? Math.round((Number(row?.kept ?? 0) / of) * 100) : undefined };
}
