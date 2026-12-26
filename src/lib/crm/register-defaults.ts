import { sql, type Db } from "@/lib/admin/db";
import { companyForEmail } from "./contacts";
import type { CrmEmail } from "./emails";
import type { CatalogLookup } from "./enquiries";
import { splitThread } from "./mail/parse";
import type { CrmSettings } from "./settings";

/**
 * What the register panel starts with for an email, from the rule-based reading: fresh or
 * reference (a forward from another business), the customer from the original message, products
 * with quantities, grade and CAS, the delivery city, and whether each product is listed.
 */

export interface RegisterProduct {
  name: string;
  cas: string;
  grade: string;
  quantity?: number;
  unit: string;
  match: string;
  listed: boolean;
}

export interface RegisterDefaults {
  emailId: string;
  subject: string;
  type: "fresh" | "reference";
  referrer: { business: string; email: string };
  customer: { name: string; organisation: string; email: string; phone: string };
  deliverTo: string;
  products: RegisterProduct[];
  ackDefault: boolean;
  thankDefault: boolean;
  ackTemplate: string;
  wantsCoa: boolean;
  wantsSample: boolean;
  likelihood: "high" | "medium" | "low";
  /** Uploaded threads: the messages, oldest first, each with a checkbox. */
  parts?: { from: string; date: string; text: string; ours: boolean }[];
  existingCustomer?: { id: string; name: string };
  /** No customer has this email, but its domain is a buyer's: ask whether they work there. */
  sameCompany?: { id: string; name: string; domain: string };
  /** From Claude's reading: when it is needed, and notes (documents, target price). */
  neededBy?: string;
  notes?: string;
  /** Who filled the panel: Claude, or the rule-based reading. */
  readBy?: "claude" | "rules";
}

async function supplierCounts(db: Db, keys: string[]) {
  if (keys.length === 0) return new Map<string, number>();
  const rows = await db.query(sql`
    SELECT ingredient_key, count(DISTINCT supplier_id)::int AS n FROM supplier_ingredients si
    JOIN suppliers s ON s.id = si.supplier_id AND s.status = 'active'
    WHERE ingredient_key = ANY (${keys}::text[]) GROUP BY ingredient_key`);
  return new Map(rows.map((r) => [String(r.ingredient_key), Number(r.n)]));
}

export async function registerDefaults(
  db: Db,
  email: CrmEmail,
  settings: CrmSettings,
  catalog: CatalogLookup,
  own: Set<string>,
): Promise<RegisterDefaults> {
  const reading = email.reading;
  const forward = reading.forward;
  const forwardedByOther =
    forward?.forwarded &&
    forward.original?.email &&
    forward.original.email.toLowerCase() !== email.fromEmail &&
    !own.has(email.fromEmail);
  const claude =
    reading.claude?.by === "claude" &&
    (reading.claude.type === "buyer_fresh" || reading.claude.type === "buyer_reference")
      ? reading.claude
      : undefined;
  const value = (f: keyof NonNullable<typeof claude>["fields"]) =>
    claude?.fields[f]?.value.trim() ?? "";
  const contact = reading.contact ?? { name: email.fromName, email: email.fromEmail };
  const company = reading.company;
  const enquiry = reading.enquiry;
  const read = claude?.products.length
    ? claude.products.map((p) => ({
        name: p.name,
        cas: p.cas,
        grade: p.grade,
        quantity: p.quantity ?? undefined,
        unit: p.unit,
        sample: p.sample,
      }))
    : (enquiry?.products ?? []);
  const resolved = read.map((p) => catalog.resolve(p.name));
  const counts = await supplierCounts(
    db,
    resolved.map((r) => r?.key).filter((k): k is string => Boolean(k)),
  );
  const products: RegisterProduct[] = read.map((p, i) => {
    const key = resolved[i]?.key;
    const n = key ? (counts.get(key) ?? 0) : 0;
    const listed = Boolean(resolved[i]?.slug);
    return {
      name: p.name,
      cas: p.cas,
      grade: [p.grade, p.sample ? "Sample" : ""].filter(Boolean).join(" · "),
      quantity: p.quantity,
      unit: p.unit || "kg",
      listed,
      match: `${listed ? "In catalogue" : "Not listed"} · ${n} ${n === 1 ? "supplier" : "suppliers"}`,
    };
  });
  const [existing] = contact.email
    ? await db.query(sql`
        SELECT cu.id, coalesce(nullif(cu.organisation, ''), nullif(cu.name, ''), cu.email) AS label
        FROM customers cu
        WHERE cu.type = 'buyer' AND (lower(cu.email) = ${contact.email.toLowerCase()}
          OR EXISTS (SELECT 1 FROM contacts c WHERE c.customer_id = cu.id
            AND lower(c.email) = ${contact.email.toLowerCase()}))
        ORDER BY lower(cu.email) = ${contact.email.toLowerCase()} DESC LIMIT 1`)
    : [];
  // A new person at a buyer's company domain: offered as that buyer's contact (never automatic).
  const sameCompany =
    !existing && contact.email
      ? await companyForEmail(db, "customer", contact.email, "buyer")
      : undefined;
  const defaults: RegisterDefaults = {
    emailId: email.id,
    subject: email.subject,
    type: forwardedByOther ? "reference" : "fresh",
    referrer: forwardedByOther
      ? { business: company?.company || email.fromName || email.fromEmail, email: email.fromEmail }
      : { business: "", email: "" },
    customer: {
      name: contact.name,
      organisation: forwardedByOther ? "" : company?.company || "",
      email: contact.email,
      phone: forwardedByOther ? "" : company?.phone || "",
    },
    deliverTo: enquiry?.deliverTo ?? "",
    products,
    ackDefault: settings.ackOnRegister,
    thankDefault: settings.thankReferrerDefault,
    ackTemplate: settings.ackTemplate,
    wantsCoa: enquiry?.wantsCoa ?? false,
    wantsSample: enquiry?.wantsSample ?? false,
    likelihood: enquiry?.likelihood ?? "low",
    parts: email.captureId
      ? splitThread({ ...email, date: email.sentAt, text: email.body }).map((p) => ({
          from: p.fromName || p.fromEmail || "Unknown sender",
          date: p.date,
          text: p.text,
          ours: own.has(p.fromEmail.toLowerCase()),
        }))
      : undefined,
    existingCustomer: existing
      ? { id: String(existing.id), name: String(existing.label) }
      : undefined,
    sameCompany,
  };
  if (!claude) return { ...defaults, readBy: "rules" };
  const reference = claude.type === "buyer_reference";
  const unit = (u: string) =>
    /^(g|gm|grams?)$/i.test(u) ? "g" : /^(l|ltr|litres?|liters?)$/i.test(u) ? "L" : u || "kg";
  return {
    ...defaults,
    readBy: "claude",
    type: reference ? "reference" : "fresh",
    referrer: reference
      ? {
          business: value("referrer") || defaults.referrer.business || email.fromName,
          email: defaults.referrer.email || email.fromEmail,
        }
      : { business: "", email: "" },
    customer: {
      name: value("poc") || defaults.customer.name,
      organisation: value("company") || defaults.customer.organisation,
      email: (value("email").includes("@")
        ? value("email")
        : defaults.customer.email
      ).toLowerCase(),
      phone: value("phone") || defaults.customer.phone,
    },
    deliverTo: value("city") || defaults.deliverTo,
    neededBy: value("deliveryDate"),
    notes: [
      value("documents") ? `Documents: ${value("documents")}` : "",
      value("targetPrice") ? `Target price: ${value("targetPrice")}` : "",
      value("designation") ? `POC: ${value("designation")}` : "",
    ]
      .filter(Boolean)
      .join(" · "),
    products: defaults.products.map((p) => ({ ...p, unit: unit(p.unit) })),
  };
}
