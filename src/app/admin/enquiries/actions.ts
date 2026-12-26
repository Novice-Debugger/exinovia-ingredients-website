"use server";

import { refresh } from "next/cache";
import { redirect } from "next/navigation";
import type { FormState } from "@/components/admin/action-form";
import { getDb, sql, type Db } from "@/lib/admin/db";
import { crmSendOptions } from "@/lib/crm/outbox";
import { requireUser } from "@/lib/admin/session";
import { addSupplierIngredient } from "@/lib/admin/suppliers";
import {
  clean,
  currencies,
  EMAIL_PATTERN,
  parseAmount,
  parseLeadDays,
  parseMoqKg,
  priceUnits,
} from "@/lib/admin/supplier-values";
import { catalogLookup } from "@/lib/crm/catalog";
import { linkEnquiryCustomers } from "@/lib/crm/customers";
import { isIsoDate } from "@/lib/crm/dates";
import {
  addEntry,
  addProduct,
  createEnquiry,
  deleteEnquiry,
  enquiryIdOf,
  productInput,
  recordOutcome,
  removeProduct,
  restoreEnquiry,
  setBuyerFollowUp,
  setBuyerStep,
  setOwner,
  setStage,
  updateCustomer,
  updateProduct,
  updateRequirement,
  validId,
  type ProductInput,
} from "@/lib/crm/enquiries";
import { renderEnquiryRfq } from "@/lib/crm/rfq-email";
import {
  addSupplier,
  chaseSupplier,
  markNoReply,
  recordQuote,
  refreshMatches,
  releaseStuckSends,
  removeSupplier,
  rfqContent,
  selectQuote,
  sendRfqs,
  setEnquirySupplierContact,
  setShortlisted,
  setSupplierFollowUp,
} from "@/lib/crm/sourcing";
import { isBuyerStep, isSource, isStage, lostReasons, quantityUnits } from "@/lib/crm/values";
import { MailConfigError } from "@/lib/mail";
import { getEmail } from "@/lib/crm/emails";
import { sendCrmEmail } from "@/lib/crm/outbox";
import { acceptCurrentQuotation } from "@/lib/crm/quotations";
import { prepareThankYou, sendDraft } from "@/lib/crm/register";

/*
 * Changes made on an enquiry page. Every action checks who is signed in, finds the enquiry from
 * its reference, and refreshes the page.
 */

const text = (data: FormData, name: string, max = 200) => clean(data.get(name)).slice(0, max);
const paragraph = (data: FormData, name: string, max = 4000) =>
  String(data.get(name) ?? "")
    .replace(/\r\n?/g, "\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim()
    .slice(0, max);
const fail = (message: string): FormState => ({ ok: false, message });
const done = (message = "Saved."): FormState => {
  refresh();
  return { ok: true, message };
};

async function context(data: FormData) {
  const user = await requireUser();
  const db = await getDb();
  const enquiryId = await enquiryIdOf(db, text(data, "reference", 40));
  return { user, db, enquiryId };
}

const GONE = "This enquiry no longer exists. Reload the page.";

/* ---------- Delete and restore ---------- */

/** Hides the enquiry (Deleted tab). Nothing is removed, so it can be restored. */
export async function deleteEnquiryAction(_: FormState, data: FormData): Promise<FormState> {
  const { user, db, enquiryId } = await context(data);
  if (!enquiryId) return fail(GONE);
  if (!(await deleteEnquiry(db, enquiryId, user.name))) return fail("Already deleted.");
  return done(`${text(data, "reference", 40)} deleted. Restore it from the Deleted tab.`);
}

export async function restoreEnquiryAction(_: FormState, data: FormData): Promise<FormState> {
  const { user, db, enquiryId } = await context(data);
  if (!enquiryId) return fail(GONE);
  if (!(await restoreEnquiry(db, enquiryId, user.name))) return fail("It is not deleted.");
  return done(`${text(data, "reference", 40)} restored.`);
}

/* ---------- Stage, owner, buyer side ---------- */

export async function updateStageAction(_: FormState, data: FormData): Promise<FormState> {
  const { user, db, enquiryId } = await context(data);
  if (!enquiryId) return fail(GONE);
  const stage = text(data, "stage");
  if (!isStage(stage)) return fail("Choose a stage.");
  const reason = text(data, "lostReason");
  if (stage === "lost" && !lostReasons.includes(reason as (typeof lostReasons)[number]))
    return fail("Choose why the enquiry was lost.");
  const changed = await setStage(db, enquiryId, stage, user.name, {
    lostReason: stage === "lost" ? reason : undefined,
    note: text(data, "note", 300),
  });
  return changed
    ? done("Stage updated.")
    : { ok: true, message: "The enquiry is already at this stage." };
}

export async function setOwnerAction(_: FormState, data: FormData): Promise<FormState> {
  const { user, db, enquiryId } = await context(data);
  if (!enquiryId) return fail(GONE);
  const owner = text(data, "owner");
  if (owner && !validId(owner)) return fail("Choose a team member.");
  if (!(await setOwner(db, enquiryId, owner || undefined, user.name)))
    return fail("That team member is no longer active.");
  return done("Owner updated.");
}

export async function buyerStepAction(_: FormState, data: FormData): Promise<FormState> {
  const { user, db, enquiryId } = await context(data);
  if (!enquiryId) return fail(GONE);
  const step = text(data, "step");
  if (!isBuyerStep(step)) return fail("Unknown step.");
  await setBuyerStep(db, enquiryId, step, text(data, "on") === "yes", user.name);
  return done();
}

export async function buyerFollowUpAction(_: FormState, data: FormData): Promise<FormState> {
  const { user, db, enquiryId } = await context(data);
  if (!enquiryId) return fail(GONE);
  if (text(data, "intent") === "clear") {
    await setBuyerFollowUp(db, enquiryId, undefined, "", user.name);
    return done("Follow-up cleared.");
  }
  const on = text(data, "on");
  if (!isIsoDate(on)) return fail("Choose the follow-up date.");
  await setBuyerFollowUp(db, enquiryId, on, text(data, "reason", 160), user.name);
  return done("Follow-up set.");
}

export async function addEntryAction(_: FormState, data: FormData): Promise<FormState> {
  const { user, db, enquiryId } = await context(data);
  if (!enquiryId) return fail(GONE);
  const body = paragraph(data, "text");
  if (!body) return fail("Write the note first.");
  const type = text(data, "type") === "call" ? "call" : "note";
  const supplierId = text(data, "supplierId");
  await addEntry(
    db,
    enquiryId,
    validId(supplierId)
      ? { type, side: "supplier", supplierId, text: body }
      : { type, side: "buyer", text: body },
    user.name,
  );
  return done(type === "call" ? "Call logged." : "Note added.");
}

export async function updateCustomerAction(_: FormState, data: FormData): Promise<FormState> {
  const { db, enquiryId } = await context(data);
  if (!enquiryId) return fail(GONE);
  const customer = {
    name: text(data, "name", 120),
    organisation: text(data, "organisation", 160),
    email: text(data, "email", 160),
    phone: text(data, "phone", 40),
  };
  if (!customer.name && !customer.organisation)
    return fail("Enter the customer's name or company.");
  if (customer.email && !EMAIL_PATTERN.test(customer.email))
    return fail("Check the customer's email address.");
  const business = text(data, "referrerBusiness", 160);
  const referrerEmail = text(data, "referrerEmail", 160);
  if (referrerEmail && !EMAIL_PATTERN.test(referrerEmail))
    return fail("Check the referring business's email.");
  const referrer =
    text(data, "type") === "reference" ? { business, email: referrerEmail } : undefined;
  if (referrer && !referrer.business) return fail("Enter the business that referred this enquiry.");
  await updateCustomer(db, enquiryId, customer, referrer, data.get("thankReferrer") === "yes");
  return done("Customer details saved.");
}

export async function updateRequirementAction(_: FormState, data: FormData): Promise<FormState> {
  const { db, enquiryId } = await context(data);
  if (!enquiryId) return fail(GONE);
  await updateRequirement(db, enquiryId, {
    deliverTo: text(data, "deliverTo", 160),
    neededBy: text(data, "neededBy", 80),
  });
  return done("Requirement saved.");
}

/* ---------- Products ---------- */

const quantityOf = (data: FormData, name: string) => {
  const raw = text(data, name, 20).replace(/,/g, "");
  if (!raw) return { value: undefined };
  const value = Number(raw);
  return Number.isFinite(value) && value > 0 && value < 1e9 ? { value } : { error: true };
};
const unitOf = (data: FormData, name: string) => {
  const unit = text(data, name);
  return (quantityUnits as readonly string[]).includes(unit) ? unit : "kg";
};

export async function addProductAction(_: FormState, data: FormData): Promise<FormState> {
  const { user, db, enquiryId } = await context(data);
  if (!enquiryId) return fail(GONE);
  const quantity = quantityOf(data, "quantity");
  if (quantity.error) return fail("Enter the quantity as a number, e.g. 25.");
  const input = productInput(
    {
      name: text(data, "name", 160),
      grade: text(data, "grade"),
      quantity: quantity.value,
      unit: unitOf(data, "unit"),
      packing: text(data, "packing", 120),
    },
    catalogLookup(),
  );
  if (!input) return fail("Enter the product name.");
  await addProduct(db, enquiryId, input, user.name);
  await refreshMatches(db, enquiryId, catalogLookup());
  return { ...done(`${input.name} added.`) };
}

export async function updateProductAction(_: FormState, data: FormData): Promise<FormState> {
  const { user, db, enquiryId } = await context(data);
  if (!enquiryId) return fail(GONE);
  const productId = text(data, "productId");
  if (!validId(productId)) return fail("This product no longer exists.");
  if (text(data, "intent") === "remove") {
    await removeProduct(db, enquiryId, productId, user.name);
    return done("Product removed.");
  }
  const quantity = quantityOf(data, "quantity");
  if (quantity.error) return fail("Enter the quantity as a number, e.g. 25.");
  const saved = await updateProduct(db, enquiryId, productId, {
    grade: text(data, "grade"),
    quantity: quantity.value,
    unit: unitOf(data, "unit"),
    packing: text(data, "packing", 120),
  });
  return saved ? done("Product saved.") : fail("This product no longer exists.");
}

/** The buyer's order: won/lost per product, or "Not a PO". */
export async function outcomeAction(_: FormState, data: FormData): Promise<FormState> {
  const { user, db, enquiryId } = await context(data);
  if (!enquiryId) return fail(GONE);
  if (text(data, "intent") === "not-po") {
    await setBuyerStep(db, enquiryId, "po_received", false, user.name);
    return done("Marked as not a purchase order.");
  }
  const productIds = data.getAll("productId").map(String).filter(validId);
  const outcomes = productIds.map((productId) => ({
    productId,
    won: text(data, `outcome-${productId}`) !== "lost",
    reason: text(data, `reason-${productId}`),
  }));
  if (outcomes.length === 0) return fail("This enquiry has no products to record.");
  const missing = outcomes.find(
    (o) => !o.won && !lostReasons.includes(o.reason as (typeof lostReasons)[number]),
  );
  if (missing) return fail("Choose a reason for each product not ordered.");
  const value = text(data, "orderValue", 20);
  const orderValue = value ? parseAmount(value) : undefined;
  if (value && orderValue === undefined) return fail("Enter the order value as a number.");
  const result = await recordOutcome(db, enquiryId, outcomes, orderValue, user.name);
  if (!result) return fail("This enquiry has no products to record.");
  if (result === "won") {
    await acceptCurrentQuotation(db, enquiryId);
    const draft = await prepareThankYou(db, enquiryId, user.name);
    return done(
      draft
        ? "Marked as won. A thank-you note to the referrer is ready to review."
        : "Marked as won.",
    );
  }
  return done("Marked as lost: no product was ordered.");
}

/* ---------- Suppliers ---------- */

export async function findSuppliersAction(_: FormState, data: FormData): Promise<FormState> {
  const { db, enquiryId } = await context(data);
  if (!enquiryId) return fail(GONE);
  const found = await refreshMatches(db, enquiryId, catalogLookup());
  return done(
    found ? "Supplier matches updated." : "No supplier lists these products yet. Add one by hand.",
  );
}

export async function addSupplierAction(_: FormState, data: FormData): Promise<FormState> {
  const { user, db, enquiryId } = await context(data);
  if (!enquiryId) return fail(GONE);
  const supplierId = text(data, "supplierId");
  if (!(await addSupplier(db, enquiryId, supplierId, undefined, user.name)))
    return fail("Choose a supplier.");
  return done("Supplier added.");
}

export async function removeSupplierAction(_: FormState, data: FormData): Promise<FormState> {
  const { user, db, enquiryId } = await context(data);
  if (!enquiryId) return fail(GONE);
  const removed = await removeSupplier(db, enquiryId, text(data, "supplierId"), user.name);
  return removed
    ? done("Supplier removed.")
    : fail("A supplier that has been asked cannot be removed.");
}

function mailProblem(error: unknown): FormState {
  console.error("[crm] mail setup", error);
  return fail(
    error instanceof MailConfigError
      ? "Email sending is not set up on the server, so nothing was sent. Check the mail settings in Vercel."
      : "Something went wrong before sending, so nothing was sent. Try again.",
  );
}

export async function sendRfqsAction(_: FormState, data: FormData): Promise<FormState> {
  const { user, db, enquiryId } = await context(data);
  if (!enquiryId) return fail(GONE);
  const supplierIds = data.getAll("supplier").map(String).filter(validId);
  if (supplierIds.length === 0) return fail("Tick at least one supplier.");
  if (supplierIds.length > 50) return fail("Send to at most 50 suppliers at a time.");
  let options;
  try {
    options = await crmSendOptions(db, { name: user.name, email: user.email });
  } catch (error) {
    return mailProblem(error);
  }
  if (text(data, "intent") === "test") {
    const content = await rfqContent(db, enquiryId, supplierIds[0]!);
    if (!content || content.products.length === 0)
      return fail("There is nothing to ask this supplier about.");
    const email = renderEnquiryRfq(content, options.sender, options.company);
    try {
      await options.mailer.send({
        ...email,
        subject: `[Test] ${email.subject}`,
        to: [user.email],
        from: options.from,
        replyTo: options.replyTo,
      });
    } catch (error) {
      console.error("[crm] test RFQ failed", error);
      return fail("The test email could not be sent. Check the mail settings in Vercel.");
    }
    return {
      ok: true,
      message: `Test sent to ${user.email}, written as ${content.supplierName} would receive it. No supplier was emailed.`,
    };
  }
  await releaseStuckSends(db, enquiryId);
  const { sent, failed } = await sendRfqs(db, enquiryId, supplierIds, options, user.name);
  refresh();
  if (sent === 0 && failed === 0)
    return { ok: true, message: "These suppliers have already been asked." };
  return failed
    ? fail(`Sent to ${sent}. ${failed} could not be sent; see the supplier list for the reason.`)
    : { ok: true, message: `Request sent to ${sent} supplier${sent === 1 ? "" : "s"}.` };
}

export async function recordQuoteAction(_: FormState, data: FormData): Promise<FormState> {
  const { user, db, enquiryId } = await context(data);
  if (!enquiryId) return fail(GONE);
  const quoteId = text(data, "quoteId");
  if (!validId(quoteId)) return fail("This price row no longer exists.");
  const status = text(data, "status");
  if (status !== "quoted" && status !== "not_available" && status !== "asked")
    return fail("Choose what the supplier answered.");
  const priceText = text(data, "price", 20);
  const price = priceText ? parseAmount(priceText) : undefined;
  if (priceText && price === undefined) return fail("Enter the price as a number, e.g. 1450.");
  const moqText = text(data, "moq", 20);
  const moqKg = moqText ? parseMoqKg(moqText) : undefined;
  if (moqText && moqKg === undefined) return fail("Enter the minimum order in kg, e.g. 25.");
  const leadText = text(data, "leadDays", 10);
  const leadDays = leadText ? parseLeadDays(leadText) : undefined;
  if (leadText && leadDays === undefined) return fail("Enter the lead time in days, e.g. 7.");
  const currency = (currencies as readonly string[]).includes(text(data, "currency"))
    ? text(data, "currency")
    : "INR";
  const priceUnit = priceUnits.some((u) => u.id === text(data, "priceUnit"))
    ? text(data, "priceUnit")
    : "kg";
  const input = {
    status,
    price,
    currency,
    priceUnit,
    moqKg,
    leadDays,
    notes: text(data, "notes", 500),
  } as const;
  if (!(await recordQuote(db, enquiryId, quoteId, input, user.name)))
    return fail("This price row no longer exists.");

  if (status === "quoted" && price !== undefined && data.get("saveOffer") === "yes")
    await saveListedPrice(db, quoteId, input, user.name);
  return done(status === "quoted" ? "Price saved." : "Answer saved.");
}

/** Copies a quote into the supplier's own product list, so future matches show it. */
async function saveListedPrice(
  db: Db,
  quoteId: string,
  input: {
    price?: number;
    currency: string;
    priceUnit: string;
    moqKg?: number;
    leadDays?: number;
    notes: string;
  },
  actor: string,
) {
  const [row] = await db.query(sql`
    SELECT q.supplier_id, p.ingredient_key, p.product_slug, p.name, p.grade FROM enquiry_quotes q
    JOIN enquiry_products p ON p.id = q.product_id WHERE q.id = ${quoteId}`);
  if (!row) return;
  await addSupplierIngredient(
    db,
    String(row.supplier_id),
    {
      key: String(row.ingredient_key),
      slug: (row.product_slug as string | null) ?? undefined,
      name: String(row.name),
    },
    {
      grade: String(row.grade ?? ""),
      price: input.price,
      currency: input.currency,
      priceUnit: input.priceUnit,
      moqKg: input.moqKg,
      leadTimeDays: input.leadDays,
      notes: input.notes,
    },
    actor,
  );
}

export async function selectQuoteAction(_: FormState, data: FormData): Promise<FormState> {
  const { user, db, enquiryId } = await context(data);
  if (!enquiryId) return fail(GONE);
  const ids = data.getAll("quoteId").map(String).filter(validId);
  if (ids.length === 0) return fail("Choose a price.");
  const selected = text(data, "selected") !== "no";
  let ok = 0;
  for (const id of ids) if (await selectQuote(db, enquiryId, id, selected, user.name)) ok++;
  return ok
    ? done(selected ? "Chosen for the buyer quote." : "Choice cleared.")
    : fail("Only quoted prices can be chosen.");
}

export async function shortlistAction(_: FormState, data: FormData): Promise<FormState> {
  const { db, enquiryId } = await context(data);
  if (!enquiryId) return fail(GONE);
  await setShortlisted(db, enquiryId, text(data, "supplierId"), text(data, "on") === "yes");
  return done();
}

/** "Send to": which of the supplier's contacts gets this enquiry's price request. */
export async function supplierContactAction(_: FormState, data: FormData): Promise<FormState> {
  const { db, enquiryId } = await context(data);
  if (!enquiryId) return fail(GONE);
  const contact = text(data, "contactId");
  const ok = await setEnquirySupplierContact(
    db,
    enquiryId,
    text(data, "supplierId"),
    validId(contact) ? contact : undefined,
  );
  if (!ok) return fail("This contact is no longer here. Reload the page.");
  return done("Recipient saved.");
}

export async function supplierFollowUpAction(_: FormState, data: FormData): Promise<FormState> {
  const { user, db, enquiryId } = await context(data);
  if (!enquiryId) return fail(GONE);
  const supplierId = text(data, "supplierId");
  if (!validId(supplierId)) return fail("Choose a supplier.");
  const intent = text(data, "intent");
  if (intent === "chase") {
    const result = await chaseSupplier(db, enquiryId, supplierId, user.name);
    return result === "no_reply"
      ? done("No reply after the follow-ups: marked as no reply.")
      : done("Follow-up recorded. The next one is set.");
  }
  if (intent === "no-reply") {
    await markNoReply(db, enquiryId, supplierId, user.name);
    return done("Marked as no reply.");
  }
  if (intent === "clear") {
    await setSupplierFollowUp(db, enquiryId, supplierId, undefined, "", user.name);
    return done("Follow-up cleared.");
  }
  const on = text(data, "on");
  if (!isIsoDate(on)) return fail("Choose the follow-up date.");
  await setSupplierFollowUp(db, enquiryId, supplierId, on, text(data, "reason", 160), user.name);
  return done("Follow-up set.");
}

/* ---------- New enquiry ---------- */

export async function createEnquiryAction(_: FormState, data: FormData): Promise<FormState> {
  const user = await requireUser();
  const source = text(data, "source");
  if (!isSource(source) || source === "website") return fail("Choose where the enquiry came from.");
  const type = text(data, "type") === "reference" ? "reference" : "fresh";
  const customer = {
    name: text(data, "name", 120),
    organisation: text(data, "organisation", 160),
    email: text(data, "email", 160),
    phone: text(data, "phone", 40),
  };
  if (!customer.name && !customer.organisation)
    return fail("Enter the customer's name or company.");
  if (customer.email && !EMAIL_PATTERN.test(customer.email))
    return fail("Check the customer's email address.");
  const referrer =
    type === "reference"
      ? { business: text(data, "referrerBusiness", 160), email: text(data, "referrerEmail", 160) }
      : undefined;
  if (referrer && !referrer.business) return fail("Enter the business that referred this enquiry.");
  if (referrer?.email && !EMAIL_PATTERN.test(referrer.email))
    return fail("Check the referring business's email.");

  const catalog = catalogLookup();
  const names = data.getAll("productName").map((v) => clean(v).slice(0, 160));
  const products: ProductInput[] = [];
  for (const [i, name] of names.entries()) {
    if (!name) continue;
    const raw = String(data.getAll("productQuantity")[i] ?? "")
      .replace(/,/g, "")
      .trim();
    const quantity = raw ? Number(raw) : undefined;
    if (raw && !(Number.isFinite(quantity) && quantity! > 0))
      return fail(`Enter the quantity of ${name} as a number.`);
    const unit = String(data.getAll("productUnit")[i] ?? "kg");
    const input = productInput(
      {
        name,
        quantity,
        unit: (quantityUnits as readonly string[]).includes(unit) ? unit : "kg",
        grade: clean(data.getAll("productGrade")[i]).slice(0, 200),
      },
      catalog,
    );
    if (input) products.push(input);
  }
  if (products.length === 0) return fail("Add at least one product.");
  const owner = text(data, "owner");
  const { id, reference } = await createEnquiry(
    await getDb(),
    {
      type,
      source,
      customer,
      referrer,
      thankReferrer: data.get("thankReferrer") === "yes",
      deliverTo: text(data, "deliverTo", 160),
      neededBy: text(data, "neededBy", 80),
      message: paragraph(data, "message"),
      products,
      ownerId: validId(owner) ? owner : undefined,
    },
    user.name,
  );
  const db = await getDb();
  await linkEnquiryCustomers(
    db,
    id,
    { ...customer, city: text(data, "deliverTo", 160) },
    referrer,
    user.name,
  );
  await refreshMatches(db, id, catalog);
  redirect(`/admin/enquiries/${reference}?created=1`);
}

/* ---------- Email from the enquiry ---------- */

/** An email to the buyer (or to one supplier) from the enquiry, kept on its timeline. */
export async function sendEnquiryEmailAction(_: FormState, data: FormData): Promise<FormState> {
  const { user, db, enquiryId } = await context(data);
  if (!enquiryId) return fail(GONE);
  const to = text(data, "to", 500)
    .split(/[,;\s]+/)
    .filter(Boolean);
  if (to.length === 0 || to.some((t) => !EMAIL_PATTERN.test(t)))
    return fail("Check the To address.");
  const subject = text(data, "subject", 300);
  const body = paragraph(data, "text", 20_000);
  if (!subject || !body) return fail("Write the subject and message.");
  const supplierId = text(data, "supplierId");
  const replyId = text(data, "replyTo");
  const parent = validId(replyId) ? await getEmail(db, replyId) : undefined;
  const result = await sendCrmEmail(db, {
    to,
    subject,
    text: body,
    replyTo: parent && parent.enquiryId === enquiryId ? parent : undefined,
    category: validId(supplierId) ? "supplier" : "enquiry",
    enquiryId,
    supplierId: validId(supplierId) ? supplierId : undefined,
    actor: user.name,
  });
  if (!result.ok)
    return fail(`The email could not be sent: ${result.error ?? "check the mail settings"}.`);
  return done(result.viaGmail ? "Email sent from Gmail." : "Email sent.");
}

/** Sends the reviewed thank-you note to the referrer (prepared when the order was won). */
export async function sendThankYouAction(_: FormState, data: FormData): Promise<FormState> {
  const { user, db, enquiryId } = await context(data);
  if (!enquiryId) return fail(GONE);
  const to = text(data, "to", 300)
    .split(/[,;\s]+/)
    .filter(Boolean);
  if (to.length === 0 || to.some((t) => !EMAIL_PATTERN.test(t)))
    return fail("Check the To address.");
  const subject = text(data, "subject", 300);
  const body = paragraph(data, "text", 10_000);
  if (!subject || !body) return fail("Write the subject and message.");
  const result = await sendDraft(
    db,
    text(data, "draftId", 20),
    { to, subject, text: body },
    user.name,
  );
  if (!result.ok) return fail(result.error ?? "The note could not be sent.");
  return done("Thank-you sent.");
}
