import {
  enquiryRateLimit,
  getEnquiryKind,
  HONEYPOT_FIELD,
  type EnquiryKindDefinition,
} from "@/config/enquiries";
import { quantityConfig } from "@/config/quantities";
import type { Catalog, Product } from "@/lib/catalog";
import { productHref } from "@/lib/catalog/links";
import { issuesToFieldErrors, type FieldErrors } from "@/lib/forms/fields";
import type { Mailer } from "@/lib/mail";
import { renderAcknowledgement, renderTeamEmail } from "./email";
import { buildEnquirySchema, type LineInput } from "./schema";
import type { EnquiryStore } from "./store";
import type { EnquiryRecord, ResolvedLine, ResolvedProduct } from "./types";

export type EnquiryResult =
  | { ok: true; reference?: string }
  | { ok: false; reason: "invalid"; fieldErrors: FieldErrors }
  | { ok: false; reason: "rate_limited" }
  | { ok: false; reason: "unknown_kind" };

export interface EnquiryServiceDeps {
  catalog: Pick<Catalog, "getProduct" | "getSegmentOf">;
  store: EnquiryStore;
  /** `null` when email is not configured: the enquiry is still registered and the failure recorded. */
  mailer: Mailer | null;
  mail: { from: string; recipients: string[] };
  company: { name: string; email: string; phone: string };
  siteUrl: string;
  /** Base URL of the CRM, for the team email's inbox link. Defaults to siteUrl. */
  crmUrl?: string;
  ipHash?: string;
  now?: () => Date;
}

const productUrl = (siteUrl: string, product: Product) => `${siteUrl}${productHref(product)}`;

function resolveProductLine(
  line: LineInput,
  product: Product,
  deps: EnquiryServiceDeps,
): ResolvedLine {
  return {
    listed: true,
    productSlug: product.slug,
    name: product.name,
    categoryName: deps.catalog.getSegmentOf(product).name,
    productUrl: productUrl(deps.siteUrl, product),
    grade: line.grade || undefined,
    gradeLabel: product.options?.label,
    specification: line.specification || undefined,
    quantity: line.quantity,
    unit: line.quantity !== undefined ? line.unit : undefined,
    packaging: line.packaging || undefined,
  };
}

/**
 * Handles every enquiry family: validate → resolve catalogue context → rate limit → register
 * (durable, idempotent) → notify the team and acknowledge the customer. Email failures are
 * recorded against the registered enquiry; they never turn a registered enquiry into an error.
 */
export async function submitEnquiry(
  kindId: string,
  input: unknown,
  deps: EnquiryServiceDeps,
): Promise<EnquiryResult> {
  const kind = getEnquiryKind(kindId);
  if (!kind) return { ok: false, reason: "unknown_kind" };

  const hasProduct =
    typeof input === "object" &&
    input !== null &&
    "product" in input &&
    !!(input as { product?: unknown }).product;
  const parsed = buildEnquirySchema(kind, { hasProduct }).safeParse(input);
  if (!parsed.success) {
    return { ok: false, reason: "invalid", fieldErrors: issuesToFieldErrors(parsed.error.issues) };
  }
  const data = parsed.data;

  // Bots fill the hidden field. Pretend it worked so they don't retry with a different payload.
  if (data[HONEYPOT_FIELD]) return { ok: true };

  const fieldErrors: FieldErrors = {};
  let product: ResolvedProduct | undefined;
  if (data.product) {
    const match = deps.catalog.getProduct(data.product.slug);
    if (!match) fieldErrors.product = "This ingredient is no longer listed.";
    else if (data.product.grade && !match.options?.values.includes(data.product.grade)) {
      fieldErrors["product.grade"] =
        `Choose a listed ${match.options?.label.toLowerCase() ?? "grade"}`;
    } else {
      product = {
        slug: match.slug,
        name: match.name,
        categoryName: deps.catalog.getSegmentOf(match).name,
        url: productUrl(deps.siteUrl, match),
        grade: data.product.grade || undefined,
        gradeLabel: match.options?.label,
      };
    }
  }

  const lines: ResolvedLine[] = [];
  data.lines.forEach((line, index) => {
    if (!line.productSlug) {
      lines.push({
        listed: false,
        name: line.name ?? "",
        specification: line.specification || undefined,
        quantity: line.quantity,
        unit: line.quantity !== undefined ? line.unit : undefined,
        packaging: line.packaging || undefined,
      });
      return;
    }
    const match = deps.catalog.getProduct(line.productSlug);
    if (!match) {
      fieldErrors[`lines.${index}`] = "This ingredient is no longer listed. Describe it instead.";
      return;
    }
    if (line.grade && !match.options?.values.includes(line.grade)) {
      fieldErrors[`lines.${index}.grade`] =
        `Choose a listed ${match.options?.label.toLowerCase() ?? "grade"}`;
      return;
    }
    lines.push(resolveProductLine(line, match, deps));
  });

  if (kind.lines === "product" && product && lines[0] && lines[0].productSlug !== product.slug) {
    fieldErrors.lines = "The requirement does not match this ingredient.";
  }
  if (Object.keys(fieldErrors).length > 0) return { ok: false, reason: "invalid", fieldErrors };

  const now = deps.now?.() ?? new Date();
  if (deps.ipHash) {
    const since = new Date(now.getTime() - enquiryRateLimit.windowMinutes * 60_000);
    if (
      (await deps.store.countRecentSubmissions(deps.ipHash, since)) >=
      enquiryRateLimit.maxSubmissions
    ) {
      return { ok: false, reason: "rate_limited" };
    }
  }

  const enquiry = {
    submissionId: data.submissionId,
    kind: kind.id,
    family: kind.family,
    contact: data.contact,
    fields: data.fields,
    product,
    lines,
    pasted: data.pasted || undefined,
    sourcePath: data.sourcePath,
    ipHash: deps.ipHash,
  };
  const { reference, created } = await deps.store.register(enquiry, now);
  if (created)
    await deliver(
      kind,
      {
        ...enquiry,
        reference,
        status: "registered",
        teamNotification: "pending",
        customerAcknowledgement: "pending",
        createdAt: now,
        updatedAt: now,
      },
      deps,
    );
  return { ok: true, reference };
}

async function deliver(
  kind: EnquiryKindDefinition,
  record: EnquiryRecord,
  deps: EnquiryServiceDeps,
) {
  const context = {
    companyName: deps.company.name,
    siteUrl: deps.siteUrl,
    crmUrl: deps.crmUrl ?? deps.siteUrl,
    timeZone: quantityConfig.timeZone,
  };

  if (!deps.mailer) {
    await deps.store.recordDelivery(record.reference, "team", "failed", "email is not configured");
  } else {
    try {
      await deps.mailer.send({
        ...renderTeamEmail(kind, record, context),
        to: deps.mail.recipients,
        from: deps.mail.from,
        replyTo: record.contact.email,
      });
      await deps.store.recordDelivery(record.reference, "team", "sent");
    } catch (error) {
      console.error(`[enquiry] team notification failed for ${record.reference}`, error);
      await deps.store.recordDelivery(
        record.reference,
        "team",
        "failed",
        error instanceof Error ? error.message : "unknown error",
      );
    }
  }

  const customerEmail = record.contact.email;
  if (!customerEmail) {
    await deps.store.recordDelivery(record.reference, "customer", "skipped", "no email provided");
  } else if (!deps.mailer) {
    await deps.store.recordDelivery(
      record.reference,
      "customer",
      "failed",
      "email is not configured",
    );
  } else {
    try {
      await deps.mailer.send({
        ...renderAcknowledgement(kind, record, {
          ...context,
          contactEmail: deps.company.email,
          contactPhone: deps.company.phone,
        }),
        to: [customerEmail],
        from: deps.mail.from,
        replyTo: deps.company.email,
      });
      await deps.store.recordDelivery(record.reference, "customer", "sent");
    } catch (error) {
      console.error(`[enquiry] acknowledgement failed for ${record.reference}`, error);
      await deps.store.recordDelivery(
        record.reference,
        "customer",
        "failed",
        error instanceof Error ? error.message : "unknown error",
      );
    }
  }
}
