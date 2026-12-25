import { clean, EMAIL_PATTERN } from "@/lib/admin/supplier-values";
import { productInput, type CatalogLookup, type ProductInput } from "./enquiries";
import { quantityUnits } from "./values";

/** Reading the shared enquiry form fields (customer, referrer, products) from a submitted form. */

export const formText = (data: FormData, name: string, max = 200) =>
  clean(data.get(name)).slice(0, max);

export const formParagraph = (data: FormData, name: string, max = 4000) =>
  String(data.get(name) ?? "")
    .replace(/\r\n?/g, "\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim()
    .slice(0, max);

export function customerFromForm(data: FormData) {
  const customer = {
    name: formText(data, "name", 120),
    organisation: formText(data, "organisation", 160),
    email: formText(data, "email", 160).toLowerCase(),
    phone: formText(data, "phone", 40),
  };
  if (!customer.name && !customer.organisation && !customer.email)
    return { error: "Enter the customer's name, company or email." } as const;
  if (customer.email && !EMAIL_PATTERN.test(customer.email))
    return { error: "Check the customer's email address." } as const;
  return { customer } as const;
}

export function referrerFromForm(data: FormData) {
  if (formText(data, "type") !== "reference") return { referrer: undefined } as const;
  const referrer = {
    business: formText(data, "referrerBusiness", 160),
    email: formText(data, "referrerEmail", 160).toLowerCase(),
  };
  if (!referrer.business && !referrer.email)
    return { error: "Enter the business that referred this enquiry." } as const;
  if (referrer.email && !EMAIL_PATTERN.test(referrer.email))
    return { error: "Check the referring business's email." } as const;
  if (!referrer.business) referrer.business = referrer.email;
  return { referrer } as const;
}

/** Product rows: productName / productQuantity / productUnit / productGrade, in order. */
export function productsFromForm(data: FormData, catalog: CatalogLookup) {
  const names = data.getAll("productName").map((v) => clean(v).slice(0, 160));
  const products: ProductInput[] = [];
  for (const [i, name] of names.entries()) {
    if (!name) continue;
    const raw = String(data.getAll("productQuantity")[i] ?? "")
      .replace(/,/g, "")
      .trim();
    const quantity = raw ? Number(raw) : undefined;
    if (raw && !(Number.isFinite(quantity) && quantity! > 0))
      return { error: `Enter the quantity of ${name} as a number.` } as const;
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
    if (input) {
      const cas = clean(data.getAll("productCas")[i]).slice(0, 20);
      if (cas && !input.cas) input.cas = cas;
      products.push(input);
    }
  }
  if (products.length === 0) return { error: "Add at least one product." } as const;
  return { products } as const;
}
