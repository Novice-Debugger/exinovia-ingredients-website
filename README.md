# Exinovia Ingredients website

Corporate website and ingredient portfolio for **Exinovia Ingredients**, a requirement-driven manufacturer and supplier of natural, functional and specialty ingredients (Vadodara, India). Customers explore ingredients across six portfolio segments and send enquiries: a direct quotation request, multiple requirements, custom sourcing or documentation (samples are arranged as an enquiry progresses). Every enquiry is registered with a reference (e.g. `EI-ENQ-2026-00001`), emailed to the team, acknowledged to the customer and managed in a password-protected inbox. There is no online checkout.

Two founder documents govern the site:

- **Master Brand Foundation & Strategy v1.0**: approved statements live in `content/brand.ts`; vocabulary and claim limits apply to every page (see [Brand rules](#brand-rules)).
- **Master Website Strategic Blueprint v1.0 (WS01–WS07)**: enquiry families, functional requirements, typography and colour, release gates.

**Stack:** Next.js 16 (App Router, Cache Components) · React 19 · TypeScript (strict) · Tailwind CSS 4 · Zod 4 · Vitest

## Getting started

```bash
npm install
cp .env.example .env.local   # then edit; defaults log emails to the console
npm run dev                  # http://localhost:3000
```

| Script               | What it does                                             |
| -------------------- | -------------------------------------------------------- |
| `npm run dev`        | Dev server with hot reload                               |
| `npm run build`      | Production build (prerenders every page)                 |
| `npm start`          | Serve the production build                               |
| `npm test`           | Unit tests (Vitest), including catalog data checks       |
| `npm run lint`       | ESLint                                                   |
| `npm run typecheck`  | Generate route types, then `tsc --noEmit`                |
| `npm run format`     | Prettier (with Tailwind class sorting)                   |
| `npm run check`      | Format check + lint + typecheck + tests (same as CI)     |
| `npm run db:migrate` | Create/upgrade the enquiry tables (needs `DATABASE_URL`) |

## Where things live

Everything that is likely to change is data or config, kept apart from the UI code.

```
content/                     ← business content (edit freely)
  brand.ts                   approved brand statements: tagline, story, values, charter…
  company.ts                 name, contact details, address, GSTIN/CIN
  pages/                     page intros and copy (home, pages.ts, FAQ, privacy)
  catalog/
    categories.json          the six portfolio categories ("segments") and the product groups that organise the files
    attributes.json          attribute definitions (labels, formatting, public/internal)
    products/<group>.json    products, one file per product group
    index.ts                 registry of product files
src/config/                  ← site behaviour
  enquiries.ts               enquiry families (RFQ, requirements, sourcing, sample, documents, contact), statuses
  quantities.ts              units, minimums, max rows
  navigation.ts              header menu (Home, About, Ingredients, Contact Us) and footer links
  site.ts                    site URL, feature flags
src/app/globals.css          ← design tokens (colours, fonts, radii, shadows)
src/styles/fonts.ts          ← typefaces
src/lib/                     ← framework-independent logic (unit tested)
  catalog/                   schema validation, catalog index, search
  forms/                     config-driven field schemas
  enquiry/                   schema, service (register → notify → acknowledge), emails, stores (memory, Postgres)
  mail/                      email providers (console, SMTP, Resend)
src/components/              ← UI (ui/, layout/, sections/, catalog/, enquiry/, admin/, forms/, brand/)
src/proxy.ts                 ← password protection for /admin (enquiry inbox)
db/migrations/               ← SQL for the enquiry register
src/app/                     ← routes and API endpoints
```

### Common changes

| Change                               | Edit                                                                                                                                                                                                                                                                          |
| ------------------------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Add or edit a product                | `content/catalog/products/<group>.json`                                                                                                                                                                                                                                       |
| Add a product group (data file)      | Add it to `categories.json` `categories` (with its `segment`), create `products/<slug>.json`, register it in `content/catalog/index.ts`. Groups are not shown on the site; their names act as search keywords                                                                 |
| Rename or reorder the six categories | `segments` in `categories.json` (order = display order). Moving a group to another segment moves its products with it                                                                                                                                                         |
| List a product in a second group     | `"alsoListedIn": ["other-group"]` on the product (its file's group stays the primary one and decides its category)                                                                                                                                                            |
| Hide an attribute from the website   | `"visibility": "internal"` in `attributes.json` (data stays in the files; never rendered, searched or published)                                                                                                                                                              |
| Brand statements (tagline, values…)  | `content/brand.ts`, only against an approved version of the brand foundation document                                                                                                                                                                                         |
| Add a product field (e.g. INCI, CAS) | Define it in `attributes.json`, set it on products under `attributes`; list it in a segment's `listingAttributes` to show it as a column                                                                                                                                      |
| Group a field on the product page    | `"group": "identity"` (01 Identify: names and identifiers) or `"characteristics"` (02 Understand, the default) in `attributes.json`                                                                                                                                           |
| Add a filter to a category page      | List attribute keys in the segment's `filterAttributes` (`categories.json`). Options and counts come from the data; a filter with only one value is hidden                                                                                                                    |
| Company name, phone, address, GSTIN  | `content/company.ts`                                                                                                                                                                                                                                                          |
| Page copy, FAQ                       | `content/pages/*`. Copy can use tokens such as `{productCount}`, `{segmentCount}`, `{companyEmail}`                                                                                                                                                                           |
| Colours / branding                   | Tokens in `src/app/globals.css`, fonts in `src/styles/fonts.ts`. The official logo files are in `public/brand/` (`Logo` and `LogoMark` in `src/components/brand/`); the founder's line icons are in `src/components/ui/brand-icons.ts` and usable by name like any other icon |
| Form fields / new enquiry form       | `src/config/enquiries.ts`. Rendering, validation (browser and server), the `/api/enquiries/<kind>` endpoint and the emails follow automatically                                                                                                                               |
| Units or minimum quantity            | `src/config/quantities.ts`                                                                                                                                                                                                                                                    |
| Where enquiries are emailed          | `NOTIFY_EMAIL_TO` environment variable                                                                                                                                                                                                                                        |

Catalogue files are validated with Zod when the site builds and in `npm test`. A typo, a duplicate slug, an unknown attribute or an unregistered file fails with a message that names the file and the field.

**Browsing structure:** Ingredients → one of six categories (`/segments/<id>`, every ingredient listed with search) → ingredient (`/products/<slug>`). The product groups (`categories` in `categories.json`, and the `"category"` key in each product file) only organise the data and add search keywords; they have no pages. Their old `/categories/<slug>` addresses redirect permanently to their category (`src/config/legacy-redirects.ts`).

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

`slug` must be unique across all files and is the product's URL (`/products/shea-butter`), so avoid changing it once the site is live. `options` become the grade picker in the product page's enquiry form.

## How an enquiry flows

1. The customer submits one of the enquiry families from `src/config/enquiries.ts` (product page tabs, Submit Your Requirements, Custom Sourcing, Contact; the sample family is kept for existing records but no page links to it). The browser validates with the same schema as the server.
2. `POST /api/enquiries/<kind>` → `submitEnquiry` (`src/lib/enquiry/service.ts`) validates, links ingredients to the catalogue, applies a per-visitor rate limit and **registers the enquiry first** (`EI-ENQ-YYYY-NNNNN`).
3. Only then are the team notification and the customer acknowledgement sent. If an email fails, the enquiry stays registered and the failure is recorded (visible in the inbox).
4. Each form attempt carries a submission id, so a retry after a network drop never creates a duplicate.
5. The team works enquiries at `/admin/enquiries`: status lifecycle, internal notes, history and CSV export.

Storage: Postgres when `DATABASE_URL` is set; otherwise an in-memory store for development (refused in production). Run `npm run db:migrate` once after creating the database, and `npm run db:backup` for a full JSON copy.

Running the inbox, rotating secrets, backups and troubleshooting are covered in the [administrator guide](docs/ADMIN_GUIDE.md).

## Brand rules

From the brand foundation document. Check new copy against them before publishing:

- **Identity:** "requirement-driven manufacturer and supplier of natural, functional and specialty ingredients". Never imply that every item is manufactured in-house.
- **Interface copy:** microcopy lives in `content/microcopy.ts` (Blueprint WS06). Success copy only after confirmed registration.
- **Tone:** professional, contemporary British English (customisable, catalogue, organisation). No retail or discount language ("shop", "cheap", "bulk deals", "buy as little as you want") and no exclamation marks.
- **Claims:** no response-time, availability, lowest-price, certification or therapeutic claims; no blanket "any quantity" promises: quantities usually start from 1 kg, with smaller quantities considered case by case (the 10 g minimum is a quiet form rule only). No customised or adaptable packaging claims: packaging is standard. Catalogue listings are distinguished from confirmed supply (`CatalogueNotice`).
- **Herbal activity claims** stay in the data but are `internal` and never shown.
- **Tagline** "Explore. Evolve. Empower." is approved subject to trademark clearance; it is defined once in `content/brand.ts`.
- **Visual system** follows Blueprint WS06: Red Hat Display/Text/Mono with a Fraunces italic accent, Exinovia Blue `#204B8A`, Cyan `#21A8C1` (decorative; text and focus rings use `#0E7286` for contrast), Graphite `#4B4B4B` and six category accents in `categories.json`. Logo and icons are the founder's official files.
- **Search engines:** every page is `noindex` until `ALLOW_INDEXING=true` (founder release authorisation, gate RG07).

## Email setup

| `MAIL_PROVIDER` | Use                                                                                                                                                                                                                  |
| --------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `console`       | Local development: prints emails to the terminal. **Refused in production** so enquiries can't be silently lost.                                                                                                     |
| `smtp`          | Any SMTP server. For Gmail: turn on 2-Step Verification, create an App Password, then set `SMTP_HOST=smtp.gmail.com`, `SMTP_PORT=465`, `SMTP_USER=<gmail>`, `SMTP_PASSWORD=<app password>`, `MAIL_FROM=<same gmail>` |
| `resend`        | [Resend](https://resend.com) API. Needs a verified sending domain (e.g. exinovia.com) for `MAIL_FROM`.                                                                                                               |

Set `NOTIFY_EMAIL_TO` to the inbox that should receive enquiries (comma-separate several). Production sends through Google Workspace SMTP as `contact@exinovia.com`. No code change is needed to change either.

## Deployment

The site is designed for [Vercel](https://vercel.com): import the repo, set the environment variables from `.env.example` (with `NEXT_PUBLIC_SITE_URL` set to the real domain), and deploy. Every catalogue and content page is prerendered as static HTML; only the form endpoints run on the server.

Canonical URLs, the sitemap and robots.txt use `NEXT_PUBLIC_SITE_URL` if set, otherwise Vercel's production domain (`VERCEL_PROJECT_PRODUCTION_URL`), which Vercel switches to the custom domain automatically once one is attached. To connect the domain, add `exinovia.com` in Vercel → Domains, update the DNS records it shows and redeploy.

## Quality gates

`.github/workflows/ci.yml` runs `npm run check` and `npm run build` on every push and pull request.
