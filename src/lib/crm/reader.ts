import { normaliseName } from "@/lib/admin/ingredient-match";
import { splitThread } from "./mail/parse";
import { findCity, findPlace, findState } from "./places";

/**
 * Free, rule-based reading of emails (no AI service): products from the catalogue and CAS numbers,
 * quantities, grades, the delivery place, enquiry references, how likely an email is an enquiry,
 * prices, lead times and MOQs in supplier replies, forwarded chains, and company details in
 * signatures. Everything it finds is a suggestion the team checks before saving.
 */

export interface ReaderProduct {
  slug: string;
  name: string;
  cas?: string;
  aka?: readonly string[];
  category: string;
}

export interface ReaderCatalog {
  products: readonly ReaderProduct[];
}

export interface ReadProduct {
  name: string;
  slug?: string;
  cas: string;
  grade: string;
  quantity?: number;
  unit: string;
  sample: boolean;
  inCatalogue: boolean;
}

export interface EnquiryReading {
  products: ReadProduct[];
  casNumbers: string[];
  deliverTo: string;
  references: string[];
  wantsCoa: boolean;
  wantsSample: boolean;
  score: number;
  likelihood: "high" | "medium" | "low";
  /** Exact substrings of the text that were read, for highlighting. */
  highlights: string[];
}

export interface PriceReading {
  productId?: string;
  price?: number;
  currency: "INR" | "USD" | "EUR";
  priceUnit: string;
  leadDays?: number;
  moqKg?: number;
  notAvailable: boolean;
}

export interface SupplierReading {
  overall: PriceReading;
  perProduct: PriceReading[];
  references: string[];
  highlights: string[];
}

export interface Reader {
  readEnquiry(input: { subject: string; text: string }): EnquiryReading;
  readSupplierReply(
    input: { subject: string; text: string },
    products: { id: string; name: string; cas: string }[],
  ): SupplierReading;
}

/* ---------- Small helpers ---------- */

const CAS_PATTERN = /(?<![\d-])(\d{2,7})-(\d{2})-(\d)(?![\d-])/g;

/** CAS registry number with a correct check digit. */
export function validCas(cas: string): boolean {
  const m = /^(\d{2,7})-(\d{2})-(\d)$/.exec(cas.trim());
  if (!m) return false;
  const digits = (m[1]! + m[2]!).split("").reverse();
  const sum = digits.reduce((total, d, i) => total + Number(d) * (i + 1), 0);
  return sum % 10 === Number(m[3]);
}

const casIn = (text: string) =>
  [...text.matchAll(CAS_PATTERN)].map((m) => m[0]).filter((cas) => validCas(cas));

/** Enquiry references such as EI-ENQ-2026-10023, unique and upper-cased. */
export function findReferences(text: string): string[] {
  const found = [...text.matchAll(/(?<![A-Za-z0-9])EI-ENQ-(\d{4})-(\d{5})(?!\d)/gi)].map((m) =>
    m[0].toUpperCase(),
  );
  return [...new Set(found)];
}

/** Parses "1,25,000", "1,250.50", "12.5". */
export function parseNumber(raw: string): number | undefined {
  const cleaned = raw.replace(/,/g, "").trim();
  if (!/^\d+(\.\d+)?$/.test(cleaned)) return undefined;
  const n = Number(cleaned);
  return Number.isFinite(n) ? n : undefined;
}

const unique = <T>(list: T[]) => [...new Set(list)];

/* ---------- Automated mail ---------- */

const AUTOMATED_SENDER =
  /^(no-?reply|do-?not-?reply|donotreply|mailer-daemon|postmaster|notifications?|notify|alerts?|newsletters?|news|marketing|bounces?|info-noreply)[@+._-]/i;
const AUTOMATED_SUBJECT =
  /\b(out of (the )?office|automatic reply|auto-?reply|autoreply|undeliverable|undelivered mail|delivery status notification|delivery has failed|mail delivery failed|returned mail|read receipt|unsubscribe|newsletter|webinar|your order has been|invoice is ready|password reset|verify your email)\b/i;

/** Newsletters, notifications, bounces and out-of-office replies: never an enquiry. */
export function isAutomated(m: {
  fromEmail: string;
  subject: string;
  headers: Record<string, string>;
}): boolean {
  const h = m.headers;
  if (AUTOMATED_SENDER.test(m.fromEmail.trim())) return true;
  if (h["list-unsubscribe"] || h["list-id"]) return true;
  const auto = (h["auto-submitted"] ?? "").trim().toLowerCase();
  if (auto && auto !== "no") return true;
  if (/^(bulk|list|junk|auto_reply)$/i.test((h.precedence ?? "").trim())) return true;
  if (h["x-autoreply"] || h["x-autorespond"]) return true;
  if (
    /\b(all|oof|autoreply)\b/i.test(h["x-auto-response-suppress"] ?? "") &&
    /^(auto|automatic)/i.test(m.subject)
  )
    return true;
  return AUTOMATED_SUBJECT.test(m.subject);
}

/* ---------- Forwarded chains ---------- */

export interface ForwardInfo {
  forwarded: boolean;
  by?: { name: string; email: string };
  original?: { name: string; email: string; date: string; text: string };
}

const FORWARD_SUBJECT = /^\s*(?:(?:re|aw|fw|fwd)\s*:\s*)*(?:fw|fwd)\s*:/i;

/**
 * Whether the email passes on someone else's message, who passed it on, and the original sender
 * (the oldest message in the chain from a different address).
 */
export function findForward(m: {
  subject: string;
  fromName: string;
  fromEmail: string;
  date?: Date;
  text: string;
}): ForwardInfo {
  const parts = splitThread(m);
  const marker = parts.some((p) => p.forwarded);
  const forwarded = FORWARD_SUBJECT.test(m.subject) || marker;
  if (!forwarded) return { forwarded: false };
  const by = { name: m.fromName, email: m.fromEmail.toLowerCase() };
  const older = parts.slice(0, -1);
  const original =
    older.find((p) => p.fromEmail && p.fromEmail.toLowerCase() !== by.email) ??
    older.find((p) => p.fromName && p.fromName !== by.name && !p.fromEmail);
  return {
    forwarded: true,
    by,
    original: original && {
      name: original.fromName,
      email: original.fromEmail.toLowerCase(),
      date: original.date,
      text: original.text,
    },
  };
}

/* ---------- Company details from a signature ---------- */

const GSTIN = /\b\d{2}[A-Z]{5}\d{4}[A-Z][0-9A-Z]Z[0-9A-Z]\b/;
const MOBILE = /(?<![\d+])(?:\+?91[\s-]?|0)?([6-9]\d{4})[\s-]?(\d{5})(?!\d)/;
const COMPANY_WORDS =
  /\b(pvt\.?\s*ltd\.?|private\s+limited|limited|ltd\.?|llp|industries|chemicals?|enterprises|corporation|corp\.?|traders|trading|exports?|impex|pharma(?:ceuticals?)?|labs?|laboratories|organics|biotech|cosmetics|naturals|ingredients|inc\.?|co\.)(?![A-Za-z])/i;
const FREE_MAIL =
  /@(gmail|googlemail|yahoo|ymail|hotmail|outlook|live|msn|rediffmail|rediff|icloud|me|aol|proton|protonmail|zoho)\./i;
const CLOSING =
  /^(regards|best regards|kind regards|warm regards|thanks|thank you|thanks & regards|thanks and regards|sincerely|cheers|yours (truly|faithfully|sincerely))[,.!]*$/i;

const titleCase = (s: string) => s.replace(/\b[a-z]/g, (c) => c.toUpperCase());

export function readCompany(m: { fromName: string; fromEmail: string; text: string }): {
  company: string;
  contact: string;
  phone: string;
  gstin: string;
  city: string;
  state: string;
  email: string;
} {
  const parts = splitThread({ fromName: m.fromName, fromEmail: m.fromEmail, text: m.text });
  const own = parts[parts.length - 1]?.text ?? m.text;
  const lines = own
    .split("\n")
    .map((l) => l.trim())
    .filter(Boolean);
  const signature = lines.slice(-15);
  const sigText = signature.join("\n");

  const gstin = (GSTIN.exec(sigText) ?? GSTIN.exec(own))?.[0] ?? "";
  const mobile = MOBILE.exec(sigText) ?? MOBILE.exec(own);
  const phone = mobile ? `+91 ${mobile[1]} ${mobile[2]}` : "";

  const companyLine = (list: string[]) =>
    list.find(
      (l) =>
        l.length <= 80 &&
        COMPANY_WORDS.test(l) &&
        !/@|https?:|www\.|gstin|gst\s*no|phone|mobile|tel\b/i.test(l) &&
        l.split(/\s+/).length <= 8,
    );
  let company = (companyLine(signature) ?? companyLine(lines) ?? "").replace(/[,;]+$/, "");
  if (!company && m.fromEmail && !FREE_MAIL.test(m.fromEmail)) {
    const domain = m.fromEmail.split("@")[1] ?? "";
    const label = domain.split(".")[0] ?? "";
    if (label) company = titleCase(label.replace(/[-_]+/g, " "));
  }

  let contact = m.fromName.trim();
  if (!contact || COMPANY_WORDS.test(contact) || contact.includes("@")) {
    const closing = lines.findIndex((l) => CLOSING.test(l));
    const next = closing >= 0 ? lines[closing + 1] : undefined;
    contact =
      next && next.length <= 40 && !COMPANY_WORDS.test(next) && !/\d|@/.test(next) ? next : "";
  }

  const place = findPlace(sigText) ?? findPlace(own);
  return {
    company,
    contact,
    phone,
    gstin,
    city: place?.city ?? "",
    state: place?.state ?? "",
    email: m.fromEmail.toLowerCase(),
  };
}

/* ---------- Tokens and phrases ---------- */

interface Token {
  norm: string;
  start: number;
  end: number;
}

function tokenize(text: string): Token[] {
  const out: Token[] = [];
  for (const m of text.matchAll(/[\p{L}\p{N}]+/gu)) {
    const norm = normaliseName(m[0]);
    if (norm) out.push({ norm, start: m.index!, end: m.index! + m[0].length });
  }
  return out;
}

/** Words too general to be a product name on their own. */
const GENERAL_WORDS = new Set(
  "oil acid water extract powder sample price rate grade quote need please kindly the and for with salt gum wax butter base liquid solution vitamin color colour fragrance natural pure".split(
    " ",
  ),
);

interface Mention {
  key: string;
  name: string;
  slug?: string;
  cas: string;
  start: number;
  end: number;
}

/** Segments of text (lines and sentences): quantities attach to products in the same segment. */
function segments(text: string): { start: number; end: number }[] {
  const out: { start: number; end: number }[] = [];
  let start = 0;
  const re = /\n|[;!?](?=\s|$)|\.(?=\s|$)/g;
  for (const m of text.matchAll(re)) {
    const end = m.index!;
    if (end > start) out.push({ start, end });
    start = end + 1;
  }
  if (start < text.length) out.push({ start, end: text.length });
  return out;
}

const QUANTITY =
  /(?<![\w.,])(\d{1,3}(?:,\d{2,3})+(?:\.\d+)?|\d+(?:\.\d+)?)\s?(kgs?|kilo(?:gram)?s?|kilos|mts?|metric\s+tons?|tonnes?|tons?|grams?|gms?|g|litres?|liters?|ltrs?|l|millilitres?|milliliters?|ml|nos?\.?|units?|pcs|pieces)(?![\p{L}])/giu;

function normaliseUnit(raw: string): string {
  const u = raw.toLowerCase().replace(/\.$/, "");
  if (/^(kgs?|kilo(gram)?s?|kilos)$/.test(u)) return "kg";
  if (/^(mts?|metric\s+tons?|tonnes?|tons?)$/.test(u)) return "MT";
  if (/^(grams?|gms?|g)$/.test(u)) return "g";
  if (/^(litres?|liters?|ltrs?|l)$/.test(u)) return "L";
  if (/^(millilitres?|milliliters?|ml)$/.test(u)) return "mL";
  return "units";
}

const GRADE =
  /(?<![\p{L}])(IP|BP|USP|EP|JP|FCC|NF|LR|AR|cosmetic|food|pharma(?:ceutical)?|technical|tech|industrial|feed)(?![\p{L}])/giu;
const UPPER_ONLY_GRADES = new Set(["IP", "BP", "USP", "EP", "JP", "FCC", "NF", "LR", "AR"]);

function gradeLabel(raw: string): string | undefined {
  const upper = raw.toUpperCase();
  if (UPPER_ONLY_GRADES.has(upper)) return raw === upper ? upper : undefined;
  const lower = raw.toLowerCase();
  if (lower.startsWith("pharma")) return "Pharma";
  if (lower === "tech") return "Technical";
  return titleCase(lower);
}

const ENQUIRY_WORDS: [string, RegExp][] = [
  ["requirement", /\brequirements?\b/i],
  ["require", /\brequire[ds]?\b/i],
  ["need", /\bneed(ed|s)?\b/i],
  ["quote", /\bquote\b/i],
  ["quotation", /\bquotations?\b/i],
  ["price", /\bprices?\b/i],
  ["rate", /\brates?\b/i],
  ["kindly", /\bkindly\b/i],
  ["please share", /\bplease\s+(share|send|quote)\b/i],
  ["coa", /\bCOA\b|certificate of analysis/i],
  ["moq", /\bMOQ\b/i],
  ["sample", /\bsamples?\b/i],
  ["kg", /\d\s?kgs?\b/i],
  ["enquiry", /\b(enquiry|inquiry|enquire|inquire)\b/i],
  ["rfq", /\bRFQ\b/],
];

const CATALOGUE_REQUEST = /\b(catalogue|catalog|price\s*list|product\s*list|full\s+list)\b/i;

/* ---------- Supplier replies ---------- */

const PRICE_UNIT =
  "(kgs?|kilo(?:gram)?s?|kilos|grams?|gms?|g|litres?|liters?|ltrs?|l|units?|pcs|pieces?|nos?)";
const AMOUNT = "(\\d{1,3}(?:,\\d{2,3})+(?:\\.\\d+)?|\\d+(?:\\.\\d+)?)";
const CURRENCY = "(₹|rs\\.?|inr|usd|us\\$|\\$|eur|€|euro)";
const PRICE_PATTERNS: RegExp[] = [
  new RegExp(
    `${CURRENCY}\\s*${AMOUNT}\\s*(?:\\/-)?\\s*(?:(?:\\/|per|a)\\s*${PRICE_UNIT}(?![a-z]))?`,
    "gi",
  ),
  new RegExp(
    `${AMOUNT}\\s*(?:\\/-|rs\\.?|inr|rupees|usd|eur)\\s*(?:(?:\\/|per)\\s*${PRICE_UNIT}(?![a-z]))?`,
    "gi",
  ),
  new RegExp(
    `@\\s*(?:₹|rs\\.?|inr)?\\s*${AMOUNT}(?:\\s*(?:\\/|per)\\s*${PRICE_UNIT}(?![a-z]))?`,
    "gi",
  ),
  new RegExp(`${AMOUNT}\\s*(?:\\/|per)\\s*${PRICE_UNIT}(?![a-z])`, "gi"),
];

function priceUnitOf(raw: string | undefined): string {
  if (!raw) return "kg";
  const u = raw.toLowerCase();
  if (/^(grams?|gms?|g)$/.test(u)) return "g";
  if (/^(litres?|liters?|ltrs?|l)$/.test(u)) return "litre";
  if (/^(units?|pcs|pieces?|nos?)$/.test(u)) return "unit";
  return "kg";
}

function currencyOf(raw: string | undefined): PriceReading["currency"] {
  const c = (raw ?? "").toLowerCase();
  if (c === "usd" || c === "us$" || c === "$") return "USD";
  if (c === "eur" || c === "€" || c === "euro") return "EUR";
  return "INR";
}

interface FoundPrice {
  price: number;
  currency: PriceReading["currency"];
  priceUnit: string;
  match: string;
  index: number;
}

function findPrices(text: string): FoundPrice[] {
  const found: FoundPrice[] = [];
  const taken: [number, number][] = [];
  PRICE_PATTERNS.forEach((pattern, which) => {
    for (const m of text.matchAll(pattern)) {
      const start = m.index!;
      const end = start + m[0].length;
      if (taken.some(([a, b]) => start < b && end > a)) continue;
      let currency: string | undefined;
      let amount: string;
      let unit: string | undefined;
      if (which === 0)
        [, currency, amount, unit] = m as unknown as [string, string, string, string];
      else if (which === 1) {
        amount = m[1]!;
        unit = m[2];
        currency = /usd/i.test(m[0]) ? "usd" : /eur/i.test(m[0]) ? "eur" : "inr";
      } else {
        amount = m[1]!;
        unit = m[2];
      }
      const price = parseNumber(amount);
      if (price === undefined || price <= 0) continue;
      // "lead time 5 days" and "25 kg" are not prices; a bare "/kg" pattern needs a sane number.
      if (which === 3 && price < 1) continue;
      taken.push([start, end]);
      found.push({
        price,
        currency: currencyOf(currency),
        priceUnit: priceUnitOf(unit),
        match: m[0].trim(),
        index: start,
      });
    }
  });
  return found.sort((a, b) => a.index - b.index);
}

function findLeadDays(text: string): { days: number; match: string } | undefined {
  const toDays = (n: number, unit: string) => (/week/i.test(unit) ? n * 7 : n);
  const patterns = [
    /lead\s*[- ]?time\s*(?:of|is|will be|:|-)?\s*(?:about|approx\.?|around)?\s*(\d+)\s*(?:(?:-|to)\s*(\d+)\s*)?(?:working\s+)?(days?|weeks?)/i,
    /(?:dispatch|delivery|deliver|supply|ship)\w*\s+(?:in|within|after)\s+(\d+)\s*(?:(?:-|to)\s*(\d+)\s*)?(?:working\s+)?(days?|weeks?)/i,
    /within\s+(\d+)\s*(?:(?:-|to)\s*(\d+)\s*)?(?:working\s+)?(days?|weeks?)/i,
    /(\d+)\s*(?:(?:-|to)\s*(\d+)\s*)?(?:working\s+)?(days?|weeks?)\s+(?:lead|delivery|dispatch)/i,
  ];
  for (const re of patterns) {
    const m = re.exec(text);
    if (m) {
      const n = Math.max(Number(m[1]), m[2] ? Number(m[2]) : 0);
      return { days: toDays(n, m[3]!), match: m[0] };
    }
  }
  const ready =
    /\b(ready\s+stock|in\s+stock|immediate(?:ly)?\s+(?:dispatch|available|delivery)|available\s+ex[- ]stock)\b/i.exec(
      text,
    );
  return ready ? { days: 0, match: ready[0] } : undefined;
}

function findMoqKg(text: string): { kg: number; match: string } | undefined {
  const m =
    /\b(?:MOQ|minimum\s+order(?:\s+quantity)?)\s*(?:is|:|-|of|would be)?\s*(\d{1,3}(?:,\d{2,3})+(?:\.\d+)?|\d+(?:\.\d+)?)\s*(kgs?|grams?|gms?|g|mts?|tons?|tonnes?|litres?|liters?|ltrs?|l)?(?![a-z])/i.exec(
      text,
    );
  if (!m) return undefined;
  const n = parseNumber(m[1]!);
  if (n === undefined) return undefined;
  const unit = (m[2] ?? "kg").toLowerCase();
  const kg = /^(grams?|gms?|g)$/.test(unit)
    ? n / 1000
    : /^(mts?|tons?|tonnes?)$/.test(unit)
      ? n * 1000
      : n;
  return { kg, match: m[0] };
}

const NOT_AVAILABLE =
  /\b(not\s+available|regret|do\s+not\s+have|don'?t\s+have|out\s+of\s+stock|unable\s+to\s+(?:offer|supply|quote)|cannot\s+(?:offer|supply)|can'?t\s+(?:offer|supply)|not\s+in\s+our\s+range|we\s+do\s+not\s+deal)\b/i;

function readFigures(text: string, highlights: string[]): Omit<PriceReading, "productId"> {
  const prices = findPrices(text);
  const lead = findLeadDays(text);
  const moq = findMoqKg(text);
  const na = NOT_AVAILABLE.exec(text);
  // A price must not come from the MOQ or lead time phrases.
  const price = prices.find(
    (p) => !(moq && moq.match.includes(p.match)) && !(lead && lead.match.includes(p.match)),
  );
  if (price) highlights.push(price.match);
  if (lead) highlights.push(lead.match);
  if (moq) highlights.push(moq.match);
  if (na) highlights.push(na[0]);
  return {
    price: price?.price,
    currency: price?.currency ?? "INR",
    priceUnit: price?.priceUnit ?? "kg",
    leadDays: lead?.days,
    moqKg: moq?.kg,
    notAvailable: !!na && !price,
  };
}

/* ---------- The reader ---------- */

export function createReader(catalog: ReaderCatalog): Reader {
  const phrases = new Map<string, ReaderProduct>();
  // Product names first, so an alternative name never hides another product's own name.
  for (const p of catalog.products) {
    const key = normaliseName(p.name);
    if (key && !phrases.has(key)) phrases.set(key, p);
  }
  for (const p of catalog.products)
    for (const alias of p.aka ?? []) {
      const key = normaliseName(alias);
      if (key && !phrases.has(key)) phrases.set(key, p);
    }
  const byCas = new Map<string, ReaderProduct>();
  for (const p of catalog.products)
    for (const cas of casIn(p.cas ?? "")) if (!byCas.has(cas)) byCas.set(cas, p);
  const firstCas = (p: ReaderProduct) => casIn(p.cas ?? "")[0] ?? "";

  function productMentions(text: string, tokens: Token[]): Mention[] {
    const out: Mention[] = [];
    for (let i = 0; i < tokens.length;) {
      let matched = 0;
      for (let n = Math.min(6, tokens.length - i); n >= 1; n--) {
        const slice = tokens.slice(i, i + n);
        // Phrases do not run across lines.
        if (n > 1 && text.slice(slice[0]!.start, slice[n - 1]!.end).includes("\n")) continue;
        const phrase = slice.map((t) => t.norm).join(" ");
        if (n === 1 && (phrase.length < 3 || GENERAL_WORDS.has(phrase))) continue;
        if (/^\d+$/.test(phrase)) continue;
        const product = phrases.get(phrase);
        if (product) {
          out.push({
            key: product.slug,
            name: product.name,
            slug: product.slug,
            cas: firstCas(product),
            start: slice[0]!.start,
            end: slice[n - 1]!.end,
          });
          matched = n;
          break;
        }
      }
      i += matched || 1;
    }
    return out;
  }

  function casMentions(text: string, tokens: Token[], named: Mention[]): Mention[] {
    const out: Mention[] = [];
    for (const m of text.matchAll(CAS_PATTERN)) {
      const cas = m[0];
      if (!validCas(cas)) continue;
      const start = m.index!;
      const end = start + cas.length;
      const product = byCas.get(cas);
      if (product) {
        out.push({ key: product.slug, name: product.name, slug: product.slug, cas, start, end });
        continue;
      }
      // Not in the catalogue: if a named product sits right before it, it is that product's CAS.
      const lineStart = text.lastIndexOf("\n", start) + 1;
      const near = named.find((n) => n.end <= start && n.end >= lineStart && start - n.end < 30);
      if (near) {
        near.cas ||= cas;
        continue;
      }
      // Otherwise name it by the words just before it on the same line.
      const before = tokens
        .filter((t) => t.end <= start && t.start >= lineStart)
        .map((t) => text.slice(t.start, t.end))
        .filter((w) => !/^(cas|no|number|nos|rn)$/i.test(w) && !/^\d+$/.test(w))
        .slice(-4);
      const name = before.length ? before.join(" ") : `CAS ${cas}`;
      out.push({ key: `cas:${cas}`, name, cas, start, end });
    }
    return out;
  }

  function readEnquiry(input: { subject: string; text: string }): EnquiryReading {
    const text = `${input.subject}\n${input.text}`;
    const tokens = tokenize(text);
    const highlights: string[] = [];
    const named = productMentions(text, tokens);
    const cas = casMentions(text, tokens, named);
    const mentions = [...named, ...cas].sort((a, b) => a.start - b.start);
    for (const m of mentions) highlights.push(text.slice(m.start, m.end));

    const segs = segments(text);
    const segOf = (pos: number) => segs.findIndex((s) => pos >= s.start && pos < s.end);
    const nearest = (pos: number, end: number): Mention | undefined => {
      const seg = segOf(pos);
      const inSeg = mentions.filter((m) => segOf(m.start) === seg);
      if (inSeg.length === 0) return undefined;
      const distance = (m: Mention) =>
        m.end <= pos ? pos - m.end : m.start >= end ? m.start - end + 0.5 : 0;
      return inSeg.reduce((best, m) => (distance(m) < distance(best) ? m : best));
    };

    // Quantities.
    const quantities = new Map<Mention, { quantity: number; unit: string; sample: boolean }[]>();
    const loose: { quantity: number; unit: string; sample: boolean }[] = [];
    let quantityCount = 0;
    for (const m of text.matchAll(QUANTITY)) {
      const quantity = parseNumber(m[1]!);
      if (quantity === undefined || quantity <= 0) continue;
      const start = m.index!;
      const end = start + m[0].length;
      // Skip CAS fragments and prices ("1250/kg").
      if (cas.some((c) => start < c.end && end > c.start)) continue;
      if (
        /^\s*(\/|per\b)/i.test(text.slice(end, end + 5)) ||
        /(₹|rs\.?|inr)\s*$/i.test(text.slice(Math.max(0, start - 5), start))
      )
        continue;
      const sample =
        /^[\s,]*(?:\w+\s+){0,2}samples?\b/i.test(text.slice(end, end + 30)) ||
        /\bsamples?\s+(?:of\s+|qty\.?\s*:?\s*|quantity\s*:?\s*)?(?:about\s+|around\s+)?$/i.test(
          text.slice(Math.max(0, start - 30), start),
        );
      const item = { quantity, unit: normaliseUnit(m[2]!), sample };
      quantityCount++;
      highlights.push(m[0]);
      const owner = nearest(start, end);
      if (owner) quantities.set(owner, [...(quantities.get(owner) ?? []), item]);
      else loose.push(item);
    }

    // Grades.
    const grades = new Map<Mention, string[]>();
    for (const m of text.matchAll(GRADE)) {
      const label = gradeLabel(m[1]!);
      if (!label) continue;
      const owner = nearest(m.index!, m.index! + m[0].length);
      if (!owner) continue;
      grades.set(owner, [...(grades.get(owner) ?? []), label]);
      highlights.push(m[0]);
    }

    // Group mentions by product, in order of first mention.
    const groups = new Map<string, Mention[]>();
    for (const m of mentions) groups.set(m.key, [...(groups.get(m.key) ?? []), m]);
    const products: ReadProduct[] = [];
    for (const list of groups.values()) {
      const first = list[0]!;
      const qty = list.flatMap((m) => quantities.get(m) ?? []);
      const grade = unique(list.flatMap((m) => grades.get(m) ?? [])).join("/");
      const base = {
        name: first.name,
        slug: first.slug,
        cas: list.find((m) => m.cas)?.cas ?? "",
        grade,
        inCatalogue: !!first.slug,
      };
      const order = qty.find((q) => !q.sample);
      const samples = qty.filter((q) => q.sample);
      products.push({
        ...base,
        quantity: order?.quantity,
        unit: order?.unit ?? "kg",
        sample: false,
      });
      if (samples[0])
        products.push({
          ...base,
          quantity: samples[0].quantity,
          unit: samples[0].unit,
          sample: true,
        });
    }
    // With a single product, a quantity elsewhere in the email is most likely for it.
    const orderLines = products.filter((p) => !p.sample);
    if (orderLines.length === 1 && orderLines[0]!.quantity === undefined) {
      const q = loose.find((l) => !l.sample);
      if (q) Object.assign(orderLines[0]!, { quantity: q.quantity, unit: q.unit });
    }

    // Delivery place.
    let deliverTo = "";
    const deliveryMatch =
      /\b(?:deliver(?:y|ed)?|dispatch(?:ed)?|ship(?:ped|ping|ment)?|send)\s+(?:it\s+)?(?:to|at|in)\s+([A-Z][\p{L} .]{1,40}?)(?=\s*(?:[.,;:\n!?)]|$|\bfor\b|\bby\b|\bwithin\b|\bbefore\b|\band\b))/u.exec(
        text,
      ) ??
      /\b(?:location|delivery\s+(?:location|address|place)|destination)\s*[:-]\s*([^\n.,;]{2,60})/i.exec(
        text,
      );
    if (deliveryMatch) {
      const raw = deliveryMatch[1]!.trim();
      const city = findCity(raw) ?? findCity(raw.split(/\s+/)[0] ?? "");
      deliverTo = city ? `${city.city}, ${city.state}` : (findState(raw) ?? raw);
      highlights.push(raw);
    } else {
      const place = findPlace(input.text) ?? findPlace(input.subject);
      if (place) {
        deliverTo = `${place.city}, ${place.state}`;
        highlights.push(place.match);
      }
    }

    // Likelihood.
    const casNumbers = unique(casIn(text));
    let score = ENQUIRY_WORDS.filter(([, re]) => re.test(text)).length;
    score += Math.min(4, groups.size) * 2;
    score += Math.min(3, quantityCount);
    score += Math.min(2, casNumbers.length);
    let likelihood: EnquiryReading["likelihood"] =
      score >= 6 ? "high" : score >= 3 ? "medium" : "low";
    if (groups.size === 0 && CATALOGUE_REQUEST.test(text))
      likelihood = score >= 4 ? "medium" : "low";

    return {
      products,
      casNumbers,
      deliverTo,
      references: findReferences(text),
      wantsCoa: /\bCOA\b|certificate\s+of\s+analysis/i.test(text),
      wantsSample: /\bsamples?\b/i.test(text),
      score,
      likelihood,
      highlights: unique(highlights.filter((h) => h.trim())),
    };
  }

  function readSupplierReply(
    input: { subject: string; text: string },
    products: { id: string; name: string; cas: string }[],
  ): SupplierReading {
    // Only the supplier's own message: the request quoted below it repeats our quantities.
    const parts = splitThread({ fromName: "", fromEmail: "", text: input.text });
    const own = parts[parts.length - 1]?.text ?? input.text;
    const highlights: string[] = [];
    const references = findReferences(`${input.subject}\n${input.text}`);

    if (products.length <= 1) {
      const overall = readFigures(own, highlights);
      return {
        overall,
        perProduct: products.map((p) => ({ ...overall, productId: p.id })),
        references,
        highlights: unique(highlights),
      };
    }

    // Several products: each gets the figures in its own block (its line up to the next product).
    const lines = own.split("\n");
    const matchers = products.map((p) => {
      const key = normaliseName(p.name);
      const cas = p.cas.trim();
      return (line: string) => {
        const norm = ` ${normaliseName(line)} `;
        return (key && norm.includes(` ${key} `)) || (cas && line.includes(cas));
      };
    });
    const owners = lines.map((line) => matchers.findIndex((match) => match(line)));
    const blocks = products.map(() => [] as string[]);
    const generalLines: string[] = [];
    let current = -1;
    lines.forEach((line, i) => {
      if (owners[i]! >= 0) current = owners[i]!;
      else if (!line.trim()) current = -1; // a blank line ends a product block
      if (current >= 0) blocks[current]!.push(line);
      else generalLines.push(line);
    });
    const general = readFigures(generalLines.join("\n"), highlights);
    const perProduct = products.map((p, i) => {
      const own = blocks[i]!.length ? readFigures(blocks[i]!.join("\n"), highlights) : undefined;
      return {
        productId: p.id,
        price: own?.price,
        currency: own?.price !== undefined ? own.currency : general.currency,
        priceUnit: own?.price !== undefined ? own.priceUnit : general.priceUnit,
        leadDays: own?.leadDays ?? general.leadDays,
        moqKg: own?.moqKg ?? general.moqKg,
        notAvailable: own?.notAvailable ?? false,
      };
    });
    const priced = perProduct.filter((p) => p.price !== undefined);
    const overall: PriceReading = {
      price: priced.length === 1 ? priced[0]!.price : general.price,
      currency: priced.length === 1 ? priced[0]!.currency : general.currency,
      priceUnit: priced.length === 1 ? priced[0]!.priceUnit : general.priceUnit,
      leadDays: general.leadDays,
      moqKg: general.moqKg,
      notAvailable: general.notAvailable && priced.length === 0,
    };
    return { overall, perProduct, references, highlights: unique(highlights) };
  }

  return { readEnquiry, readSupplierReply };
}

/* ---------- Who a new sender is ---------- */

const MANUFACTURER_PATTERN =
  /\b(we\s+(?:are\s+)?(?:a\s+|an\s+|the\s+)?(?:leading\s+)?manufactur(?:e|er|ers|ing)|manufacturers?\s+(?:and\s+\w+\s+)?of|our\s+(?:manufacturing\s+)?(?:plant|factory|facility|unit)|we\s+produce|producers?\s+of)\b/i;
const SUPPLIER_PATTERN =
  /\b(we\s+(?:are\s+)?(?:a\s+|an\s+|the\s+)?(?:leading\s+)?(?:supply|supplier|suppliers|distributor|distributors|dealer|dealers|stockist|stockists|importer|importers|exporter|exporters|trader|traders)|we\s+deal\s+in|(?:please\s+find\s+)?(?:attached|enclosed)\s+(?:is\s+)?our\s+(?:latest\s+)?(?:price\s*list|product\s*list|catalogue|catalog|offer|rate\s*list)|our\s+(?:latest\s+)?(?:price\s*list|product\s*list|rate\s*list|product\s+range)|introduction\b)/i;
const BUYER_PATTERN =
  /\b(kindly\s+quote|please\s+quote|quote\s+(?:for|us)|send\s+(?:us\s+)?(?:your|the)\s+(?:best\s+)?(?:price|quote|quotation|rates?)|our\s+requirement|we\s+(?:need|require|are\s+looking\s+for)|requirement\s+(?:of|for)|request\s+for\s+quotation)\b/i;

/**
 * Sorts an email from an unknown sender as a buyer (an enquiry), a supplier or a manufacturer,
 * from what it says about itself ("we manufacture", "we supply", "please find attached our price
 * list") and whether a price list is attached. A request for prices always reads as a buyer.
 */
export function readSenderKind(input: {
  subject: string;
  text: string;
  hasPriceList?: boolean;
}): "buyer" | "supplier" | "manufacturer" {
  const text = `${input.subject}\n${input.text.slice(0, 4000)}`;
  if (BUYER_PATTERN.test(text)) return "buyer";
  if (MANUFACTURER_PATTERN.test(text)) return "manufacturer";
  if (SUPPLIER_PATTERN.test(text) || input.hasPriceList) return "supplier";
  return "buyer";
}
