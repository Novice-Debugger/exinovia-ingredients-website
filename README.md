# Exinovia Ingredients website

Corporate website and ingredient portfolio for **Exinovia Ingredients**, an India-based ingredient partner for natural, functional and specialty ingredients. Customers explore ingredients across six portfolio segments and send enquiries: a direct quotation request, multiple requirements or documentation (samples are arranged as an enquiry progresses). Every enquiry is registered with a reference (e.g. `EI-ENQ-2026-00001`), emailed to the team, acknowledged to the customer and managed in a password-protected inbox. There is no online checkout.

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
  company.ts                 name, contact details, location (country only), social profiles, certifications
  pages/                     page copy (home.ts: every home page section; pages.ts, FAQ, privacy)
  catalog/
    categories.json          the six categories ("segments") and the industries used as filters
    products/<segment>.json  ingredients, generated from the ingredient master workbook (do not edit by hand)
    index.ts                 registry of product files
scripts/catalog-import.mjs   ← rebuilds content/catalog/products/ from the ingredient master workbook
src/config/                  ← site behaviour
  enquiries.ts               enquiry families (RFQ, requirements, sourcing, sample, documents, contact), statuses
  quantities.ts              units, minimums, max rows
  navigation.ts              header menu (Home, About Us, Product Catalogue, Blogs & Articles, Contact Us) and footer entries
  site.ts                    site URL, feature flags
src/app/globals.css          ← design tokens (colours, fonts, radii, shadows) and the home hero fit
public/patterns/             ← topographic background drawings from the 2026 design (desktop and phone)
public/categories/           ← category illustrations
src/styles/fonts.ts          ← typefaces
src/lib/                     ← framework-independent logic (unit tested)
  catalog/                   schema validation, catalog index, list/search/filter logic, page text
  forms/                     config-driven field schemas
  enquiry/                   schema, service (register → notify → acknowledge), emails, stores (memory, Postgres)
  mail/                      email providers (console, SMTP, Resend)
src/components/              ← UI (ui/, layout/, sections/, catalog/, enquiry/, admin/, forms/, brand/)
src/proxy.ts                 ← password protection for /admin (enquiry inbox)
db/migrations/               ← SQL for the enquiry register
src/app/                     ← routes and API endpoints
```

### Common changes

| Change                                                             | Edit                                                                                                                                                                                                                                                 |
| ------------------------------------------------------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Add, remove or rename ingredients; INCI, CAS, uses, specifications | Update the ingredient master workbook, then `npm run catalog:import -- path/to/workbook.xlsx` and `npm run check`. The import rewrites `content/catalog/products/`, so changes made there by hand are lost (see [Ingredient data](#ingredient-data)) |
| Rename or reorder the six categories                               | `segments` in `categories.json` (order = display order)                                                                                                                                                                                              |
| Brand statements (tagline, values…)                                | `content/brand.ts`, only against an approved version of the brand foundation document                                                                                                                                                                |
| Add a product field                                                | Add it to `productSchema` in `src/lib/catalog/schema.ts`, read its workbook column in `scripts/lib/ingredient-master.mjs` and show it on `src/app/ingredients/[category]/[slug]/page.tsx`                                                            |
| Ingredients per catalogue page                                     | `PAGE_SIZES` (the first is the default) in `src/lib/catalog/listing.ts`                                                                                                                                                                              |
| Sentences on ingredient pages                                      | `src/lib/catalog/copy.ts` (written from the data) and `ingredient` in `content/pages/pages.ts`                                                                                                                                                       |
| Company name, phone, location, social profiles, certifications     | `content/company.ts`                                                                                                                                                                                                                                 |
| Page copy, FAQ                                                     | `content/pages/*`. Copy can use tokens such as `{productCount}`, `{segmentCount}`, `{companyEmail}`                                                                                                                                                  |
| Colours / branding                                                 | Tokens in `src/app/globals.css`, fonts in `src/styles/fonts.ts`, logo in `src/components/brand/`                                                                                                                                                     |
| Form fields / new enquiry form                                     | `src/config/enquiries.ts`. Rendering, validation (browser and server), the `/api/enquiries/<kind>` endpoint and the emails follow automatically                                                                                                      |
| Units or minimum quantity                                          | `src/config/quantities.ts`                                                                                                                                                                                                                           |
| Where enquiries are emailed                                        | `NOTIFY_EMAIL_TO` environment variable                                                                                                                                                                                                               |

Catalogue files are validated with Zod when the site builds and in `npm test`. A typo, a duplicate slug, an unknown industry or an unregistered file fails with a message that names the file and the field.

**Browsing structure:** the catalogue (`/ingredients`) → one of six categories (`/ingredients/<category>`) → ingredient (`/ingredients/<category>/<slug>`). Search, industry, product type ("Used for"), A–Z letter, sorting and page are in the address (`?q= &industry= &use= &letter= &sort= &show= &page=`): the server renders any such address, and in the browser the same links update the list in place. Search results, product types and empty lists are `noindex`; letters, pages and industries can be indexed. Former addresses (`/products`, `/products/<slug>`, `/segments/<id>`, `/categories/<slug>`) redirect permanently (`src/config/legacy-redirects.ts`, `src/app/products/[slug]/route.ts`).

**Enquiry list:** "Enquire" buttons collect ingredients in the customer's browser (`src/lib/enquiry/list-store.ts`, localStorage, up to 50). The header shows the count, and `/quote` starts with the list filled in and clears it once the enquiry is registered.

### Ingredient data

The founder's ingredient master workbook (`.xlsx`) is the single source of truth for which ingredients the site lists. `npm run catalog:import -- path/to/workbook.xlsx` converts its `Ingredient Master` sheet (`scripts/lib/ingredient-master.mjs`) and prints everything it left out:

- **One page per row**, named exactly as in the workbook. The web address comes from the category and name (`Almond Oil (BP)` → `/ingredients/essential-oils/almond-oil-bp`), so renaming or moving a row changes its address.
- **INCI name and CAS number** appear only when confirmed. Anything marked confirm, verify or blend, and any CAS number whose check digit is wrong, shows as "–".
- **Used for:** uses that name a condition or health benefit are left out (the site makes no health claims).
- **Generic specification** becomes the "Typical specifications" table; working notes ("per supplier label", "check local limits") are dropped.
- **Used together with** links to the matching ingredient where there is one (`ALIASES` maps everyday names), otherwise it is plain text.
- **Not listed:** the entries in `ON_HOLD`, and rows whose specification says "disputed" or "before listing".
- An unknown category or two names with the same web address stop the import with the row number.

Do not commit the workbook: its notes are internal. The generated files look like this:

```json
{
  "category": "cosmetics",
  "products": [
    {
      "slug": "allantoin",
      "name": "Allantoin",
      "inci": "Allantoin",
      "cas": "97-59-6",
      "form": "Powder",
      "industries": ["cosmetics-and-personal-care"],
      "uses": ["Creams", "lotions"],
      "specifications": [{ "label": "Assay", "value": "98.5–101.0%" }],
      "formulatedWith": ["glycerine"],
      "alsoUsedWith": ["ceramides"]
    }
  ]
}
```

The schema (`src/lib/catalog/schema.ts`) also supports `aka` (synonyms), `options` (a grade picker in the enquiry form), `description` and `alsoListedIn`; the import does not set them.

## How an enquiry flows

1. The customer submits one of the enquiry families from `src/config/enquiries.ts` (Submit Your Requirements, Contact; the sample and sourcing families are kept for existing records but no page links to it). The browser validates with the same schema as the server.
2. `POST /api/enquiries/<kind>` → `submitEnquiry` (`src/lib/enquiry/service.ts`) validates, links ingredients to the catalogue, applies a per-visitor rate limit and **registers the enquiry first** (`EI-ENQ-YYYY-NNNNN`).
3. Only then are the team notification and the customer acknowledgement sent. If an email fails, the enquiry stays registered and the failure is recorded (visible in the inbox).
4. Each form attempt carries a submission id, so a retry after a network drop never creates a duplicate.
5. The team works enquiries at `/admin/enquiries`: status lifecycle, internal notes, history and CSV export.

Storage: Postgres when `DATABASE_URL` is set; otherwise an in-memory store for development (refused in production). Run `npm run db:migrate` once after creating the database, and `npm run db:backup` for a full JSON copy.

Running the inbox, rotating secrets, backups and troubleshooting are covered in the [administrator guide](docs/ADMIN_GUIDE.md).

## Brand rules

From the brand foundation document. Check new copy against them before publishing:

- **Identity:** "ingredient partner". Never call Exinovia a manufacturer, distributor or trader, and never say where or how ingredients are made or sourced. The location is shown as "India" only: no street address, map or business hours.
- **Interface copy:** microcopy lives in `content/microcopy.ts` (Blueprint WS06). Success copy only after confirmed registration.
- **Tone:** professional, contemporary British English (customisable, catalogue, organisation). No retail or discount language ("shop", "cheap", "bulk deals", "buy as little as you want") and no exclamation marks.
- **Claims:** no response-time, availability, lowest-price, certification or therapeutic claims; no blanket "any quantity" promises: quantities usually start from 1 kg, with smaller quantities considered case by case (the 10 g minimum is a quiet form rule only). No customised or adaptable packaging claims: packaging is standard. Catalogue listings are distinguished from confirmed supply (`CatalogueNotice`).
- **Herbal activity claims** stay in the data but are `internal` and never shown.
- **Tagline** "Explore. Evolve. Empower." is approved subject to trademark clearance; it is defined once in `content/brand.ts`.
- **Visual system** follows the 2026 site design (pages are moving to it one at a time; Home, the header and the footer are done): Red Hat Display/Text/Mono with a Fraunces italic accent (light, for the closing phrase of section headings), Exinovia Blue `#204B8A`, Cyan `#21A8C1` (decorative), design cyan `#1B8FA5` for large text and `#157A8E` for small cyan text (4.5:1 contrast), Graphite `#4B4B4B` and six category accents in `categories.json`. Logo and icons are the founder's official files: the logo in `public/brand/` (rendered by `Logo` and `LogoMark` in `src/components/brand/`), the line icons in `src/components/ui/brand-icons.ts`, usable by name like any other icon.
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

### Footer links

Footer entries are set in `src/config/navigation.ts`. An entry with `href: null` is shown as plain text; only Sitemap is, until its page is built. "Blogs & Articles" opens a short holding page (`src/app/blogs/page.tsx`, `noindex`) until the first articles are published.
