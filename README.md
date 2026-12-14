# Exinovia Ingredients website

Corporate website and ingredient portfolio for **Exinovia Ingredients**, a requirement-driven manufacturer and supplier of natural, functional and specialty ingredients (Vadodara, India). Visitors explore ingredients across six portfolio segments, add them to a **requirements list** with grade, quantity and packaging, and request one quotation. The team receives it by email. There is no online checkout.

All copy follows the founder's **Master Brand Foundation & Strategy v1.0**: its approved statements live in `content/brand.ts`, and its vocabulary and claim limits apply to every page (see [Brand rules](#brand-rules)).

**Stack:** Next.js 16 (App Router, Cache Components) · React 19 · TypeScript (strict) · Tailwind CSS 4 · Zod 4 · Vitest

## Getting started

```bash
npm install
cp .env.example .env.local   # then edit; defaults log emails to the console
npm run dev                  # http://localhost:3000
```

| Script              | What it does                                         |
| ------------------- | ---------------------------------------------------- |
| `npm run dev`       | Dev server with hot reload                           |
| `npm run build`     | Production build (prerenders every page)             |
| `npm start`         | Serve the production build                           |
| `npm test`          | Unit tests (Vitest), including catalog data checks   |
| `npm run lint`      | ESLint                                               |
| `npm run typecheck` | Generate route types, then `tsc --noEmit`            |
| `npm run format`    | Prettier (with Tailwind class sorting)               |
| `npm run check`     | Format check + lint + typecheck + tests (same as CI) |

## Where things live

Everything that is likely to change is data or config, kept apart from the UI code.

```
content/                     ← business content (edit freely)
  brand.ts                   approved brand statements: tagline, story, values, charter…
  company.ts                 name, contact details, address, GSTIN/CIN
  pages/                     page intros and copy (home, pages.ts, FAQ, privacy)
  catalog/
    categories.json          portfolio segments and categories (order = display order)
    attributes.json          attribute definitions (labels, formatting, public/internal)
    products/<category>.json products, one file per category
    index.ts                 registry of product files
src/config/                  ← site behaviour
  quote.ts                   units, minimum quantities, reference format
  forms.ts                   quotation fields + enquiry forms (contact, custom sourcing)
  navigation.ts              header/footer links
  site.ts                    site URL, feature flags
src/app/globals.css          ← design tokens (colours, fonts, radii, shadows)
src/styles/fonts.ts          ← typefaces
src/lib/                     ← framework-independent logic (unit tested)
  catalog/                   schema validation, catalog index, search
  forms/                     config-driven field schemas
  quote/                     requirements reducer, units, quotation service, email
  enquiry/                   generic service for config-defined enquiry forms
  mail/                      email providers (console, SMTP, Resend)
src/components/              ← UI (ui/, layout/, sections/, catalog/, quote/, forms/, brand/)
src/app/                     ← routes and API endpoints
```

### Common changes

| Change                               | Edit                                                                                                                                      |
| ------------------------------------ | ----------------------------------------------------------------------------------------------------------------------------------------- |
| Add or edit a product                | `content/catalog/products/<category>.json`                                                                                                |
| Add a category                       | Add it to `categories.json` (with its `segment`), create `products/<slug>.json`, register it in `content/catalog/index.ts`                |
| Rename, reorder or move categories   | `categories.json` (product URLs don't include the category, so links keep working)                                                        |
| List a product in a second category  | `"alsoListedIn": ["other-category"]` on the product (its file's category stays the primary one)                                           |
| Hide an attribute from the website   | `"visibility": "internal"` in `attributes.json` (data stays in the files; never rendered, searched or published)                          |
| Brand statements (tagline, values…)  | `content/brand.ts`, only against an approved version of the brand foundation document                                                     |
| Add a product field (e.g. INCI, CAS) | Define it in `attributes.json`, set it on products under `attributes`; list it in a category's `listingAttributes` to show it as a column |
| Company name, phone, address, GSTIN  | `content/company.ts`                                                                                                                      |
| Page copy, FAQ                       | `content/pages/*`. Copy can use tokens such as `{productCount}`, `{segmentCount}`, `{companyEmail}`                                       |
| Colours / branding                   | Tokens in `src/app/globals.css`, fonts in `src/styles/fonts.ts`, logo in `src/components/brand/`                                          |
| Form fields / new enquiry form       | `src/config/forms.ts`. Rendering, validation (browser and server), the `/api/enquiries/<id>` endpoint and the email follow automatically  |
| Units or minimum quantity            | `src/config/quote.ts`                                                                                                                     |
| Where enquiries are emailed          | `NOTIFY_EMAIL_TO` environment variable                                                                                                    |

Catalogue files are validated with Zod when the site builds and in `npm test`. A typo, a duplicate slug, an unknown attribute or an unregistered file fails with a message that names the file and the field.

### Product data format

```json
{
  "category": "butters-waxes",
  "products": [
    {
      "slug": "shea-butter",
      "name": "Shea Butter",
      "aka": ["Butyrospermum parkii butter"],
      "options": { "label": "Refinement", "values": ["Refined", "Unrefined"] },
      "attributes": { "inci": "Butyrospermum Parkii Butter" },
      "description": "Optional; otherwise the page uses the intro template in content/pages/pages.ts.",
      "alsoListedIn": ["skin-hair-actives"]
    }
  ]
}
```

`slug` must be unique across all files and is the product's URL (`/products/shea-butter`), so avoid changing it once the site is live. `options` become the grade picker on the requirements list.

## How a quotation request flows

1. The requirements list lives in the visitor's browser (`localStorage`), shared across tabs (`src/components/quote/quote-store.ts`).
2. On submit, the browser validates the form with the same Zod schema the server uses, then POSTs JSON to `/api/quote-requests`.
3. `submitQuoteRequest` (`src/lib/quote/service.ts`) checks every ingredient line (grade, quantity, packaging) against the live catalogue, creates a reference such as `EXQ-20261212-7KQ2`, and emails the team, with the customer as reply-to.
4. A hidden honeypot field filters basic bots, and bodies over 64 KB are rejected.

The contact and custom-sourcing forms are defined in `enquiryForms` (`src/config/forms.ts`) and share one endpoint, `/api/enquiries/[form]`.

## Brand rules

From the brand foundation document. Check new copy against them before publishing:

- **Identity:** "requirement-driven manufacturer and supplier of natural, functional and specialty ingredients". Never imply that every item is manufactured in-house.
- **Tone:** professional, contemporary British English (customisable, catalogue, organisation). No retail or discount language ("shop", "cheap", "bulk deals", "buy as little as you want") and no exclamation marks.
- **Claims:** no response-time, availability, lowest-price, certification or therapeutic claims; no blanket "any quantity" promises (the 10 g minimum is a quiet form rule only). Catalogue listings are distinguished from confirmed supply (`CatalogueNotice`).
- **Herbal activity claims** stay in the data but are `internal` and never shown.
- **Tagline** "Explore. Evolve. Empower." is approved subject to trademark clearance; it is defined once in `content/brand.ts`.
- **Visual identity** is not yet approved; the logo and colour tokens are provisional and swappable in `globals.css`.

## Email setup

| `MAIL_PROVIDER` | Use                                                                                                                                                                                                                  |
| --------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `console`       | Local development: prints emails to the terminal. **Refused in production** so enquiries can't be silently lost.                                                                                                     |
| `smtp`          | Any SMTP server. For Gmail: turn on 2-Step Verification, create an App Password, then set `SMTP_HOST=smtp.gmail.com`, `SMTP_PORT=465`, `SMTP_USER=<gmail>`, `SMTP_PASSWORD=<app password>`, `MAIL_FROM=<same gmail>` |
| `resend`        | [Resend](https://resend.com) API. Needs a verified sending domain (e.g. exinovia.com) for `MAIL_FROM`.                                                                                                               |

Set `NOTIFY_EMAIL_TO` to the inbox that should receive enquiries (comma-separate several). It currently points at a personal Gmail; switch it to `contact@exinovia.com` once that mailbox works. No code change is needed.

## Deployment

The site is designed for [Vercel](https://vercel.com): import the repo, set the environment variables from `.env.example` (with `NEXT_PUBLIC_SITE_URL` set to the real domain), and deploy. Every catalogue and content page is prerendered as static HTML; only the form endpoints run on the server.

Canonical URLs, the sitemap and robots.txt use `NEXT_PUBLIC_SITE_URL` if set, otherwise Vercel's production domain (`VERCEL_PROJECT_PRODUCTION_URL`), which Vercel switches to the custom domain automatically once one is attached. To connect the domain, add `exinovia.com` in Vercel → Domains, update the DNS records it shows and redeploy.

## Quality gates

`.github/workflows/ci.yml` runs `npm run check` and `npm run build` on every push and pull request.
