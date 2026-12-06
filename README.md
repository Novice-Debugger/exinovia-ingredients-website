# Exinovia Ingredients website

Catalog and quote-request site for Exinovia Ingredients, a B2B supplier of cosmetic raw materials. Visitors browse products by category, add them to a **quote list** (any quantity from 10 g), and send one request. The team receives it by email and replies with a quote. There is no online checkout.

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
  company.ts                 name, contact details, address, GSTIN/CIN, response time
  pages/                     home, about, FAQ and privacy copy
  catalog/
    categories.json          category groups and categories (order = display order)
    attributes.json          product attribute definitions (labels, formatting)
    products/<category>.json products, one file per category
    index.ts                 registry of product files
src/config/                  ← site behaviour
  quote.ts                   units, minimum quantities, reference format
  forms.ts                   quote and contact form fields
  navigation.ts              header/footer links
  site.ts                    site URL, feature flags
src/app/globals.css          ← design tokens (colours, fonts, radii, shadows)
src/styles/fonts.ts          ← typefaces
src/lib/                     ← framework-independent logic (unit tested)
  catalog/                   schema validation, catalog index, search
  forms/                     config-driven field schemas
  quote/                     quote list reducer, units, request service, email
  contact/                   contact form service
  mail/                      email providers (console, SMTP, Resend)
src/components/              ← UI (ui/, layout/, catalog/, quote/, forms/, brand/)
src/app/                     ← routes and API endpoints
```

### Common changes

| Change                                | Edit                                                                                                                                      |
| ------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------- |
| Add or edit a product                 | `content/catalog/products/<category>.json`                                                                                                |
| Add a category                        | Add it to `categories.json`, create `products/<slug>.json`, register it in `content/catalog/index.ts`                                     |
| Rename, reorder or regroup categories | `categories.json` (product URLs don't include the category, so links keep working)                                                        |
| Add a product field (e.g. INCI, CAS)  | Define it in `attributes.json`, set it on products under `attributes`; list it in a category's `listingAttributes` to show it as a column |
| Company name, phone, address, GSTIN   | `content/company.ts`                                                                                                                      |
| Page copy, FAQ                        | `content/pages/*`. Copy can use tokens such as `{productCount}`, `{minimumOrder}`, `{responseTime}`                                       |
| Colours / branding                    | Tokens in `src/app/globals.css`, fonts in `src/styles/fonts.ts`, logo in `src/components/brand/`                                          |
| Form fields                           | `src/config/forms.ts`. Rendering, validation (browser and server) and the notification email follow automatically                         |
| Units or minimum quantity             | `src/config/quote.ts`                                                                                                                     |
| Where enquiries are emailed           | `NOTIFY_EMAIL_TO` environment variable                                                                                                    |

Catalog files are validated with Zod when the site builds and in `npm test`. A typo, a duplicate slug, an unknown attribute or an unregistered file fails with a message that names the file and the field.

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
      "description": "Optional longer text for the product page."
    }
  ]
}
```

`slug` must be unique across all files and is the product's URL (`/products/shea-butter`), so avoid changing it once the site is live. `options` become the grade/strength picker on the quote form.

## How a quote request flows

1. The quote list lives in the visitor's browser (`localStorage`), shared across tabs (`src/components/quote/quote-store.ts`).
2. On submit, the browser validates the form with the same Zod schema the server uses, then POSTs JSON to `/api/quote-requests`.
3. `submitQuoteRequest` (`src/lib/quote/service.ts`) checks every item against the live catalog, creates a reference such as `EXQ-20261206-7KQ2`, and emails the team, with the customer as reply-to.
4. A hidden honeypot field filters basic bots, and bodies over 64 KB are rejected.

The contact form follows the same path via `/api/contact-messages`.

## Email setup

| `MAIL_PROVIDER` | Use                                                                                                                                                                                                                  |
| --------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `console`       | Local development: prints emails to the terminal. **Refused in production** so enquiries can't be silently lost.                                                                                                     |
| `smtp`          | Any SMTP server. For Gmail: turn on 2-Step Verification, create an App Password, then set `SMTP_HOST=smtp.gmail.com`, `SMTP_PORT=465`, `SMTP_USER=<gmail>`, `SMTP_PASSWORD=<app password>`, `MAIL_FROM=<same gmail>` |
| `resend`        | [Resend](https://resend.com) API. Needs a verified sending domain (e.g. exinovia.com) for `MAIL_FROM`.                                                                                                               |

Set `NOTIFY_EMAIL_TO` to the inbox that should receive enquiries (comma-separate several). It currently points at a personal Gmail; switch it to `contact@exinovia.com` once that mailbox works. No code change is needed.

## Deployment

The site is designed for [Vercel](https://vercel.com): import the repo, set the environment variables from `.env.example` (with `NEXT_PUBLIC_SITE_URL` set to the real domain), and deploy. Every catalog and content page is prerendered as static HTML; only the two form endpoints run on the server.

To connect the domain later, add `exinovia.com` in Vercel → Domains, update the DNS records it shows, then set `NEXT_PUBLIC_SITE_URL=https://www.exinovia.com` and redeploy.

## Quality gates

`.github/workflows/ci.yml` runs `npm run check` and `npm run build` on every push and pull request.
