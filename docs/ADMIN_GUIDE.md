# Exinovia website: administrator guide

How to run the website day to day: handling enquiries, routine edits, accounts, backups and fixing common problems.
For code structure, see the [README](../README.md).

## Quick reference

| What                    | Where                                                                                   |
| ----------------------- | --------------------------------------------------------------------------------------- |
| Enquiry inbox           | `https://<site>/admin/enquiries`                                                        |
| Inbox login             | Username `admin` (or `ADMIN_USER`), password `ADMIN_PASSWORD` from Vercel               |
| Where enquiry emails go | `NOTIFY_EMAIL_TO` in Vercel (currently `contact@exinovia.com`)                          |
| Hosting and settings    | Vercel → project `exinovia-ingredients-website` → Settings → Environment Variables      |
| Database                | Vercel → Storage → the Neon database (opens the Neon console)                           |
| Code                    | GitHub `Novice-Debugger/exinovia-ingredients-website`; merging to `master` deploys live |

## 1. Working the enquiry inbox

Every form on the site creates an enquiry with a reference such as `EI-ENQ-2026-00001`.
It is **saved before any email is sent**, so the inbox is the complete record even if an email fails.

### Daily routine

1. Open `/admin/enquiries`. New enquiries show the status **Received**.
2. Open an enquiry to see the customer, the ingredients and quantities, and the email delivery status.
3. Move it through the statuses as you work on it, and add a note for anything the team should know.
4. To reply, use the team email: **Reply** goes straight to the customer.

### Statuses

| Status               | Use it when                                                    |
| -------------------- | -------------------------------------------------------------- |
| Received             | New; nobody has looked at it yet                               |
| Under review         | Someone is assessing the requirement                           |
| Awaiting information | You have asked the customer for details                        |
| Quotation issued     | A quotation has been sent                                      |
| Under discussion     | Negotiating or clarifying the quotation                        |
| Converted            | It became an order                                             |
| Closed               | No further action. **A note is required** saying why it closed |

Every status change and note is kept in the enquiry's history with the time and the login name.

### Finding and exporting

- **Search** by reference, name, organisation, email or phone. Filter by status and type.
- **Export CSV** downloads the enquiries that match the current filters (opens in Excel or Google Sheets).

### When an email fails

- A red banner at the top of the inbox counts the enquiries with a failed email. **Show them** lists them.
- **Team email failed**: the team was not notified. The enquiry is safe in the inbox; contact the customer directly.
- **Confirmation failed**: the customer did not get their acknowledgement. Contact them and quote their reference.
- The enquiry page shows the error message. If failures keep happening, see [Troubleshooting](#7-troubleshooting).

### What the customer receives

If the customer gave an email address, they get an acknowledgement with their reference.
It confirms the requirement was received. It **does not** promise availability, price, supply or a response time.

## 2. Routine edits

Content lives in files, so every edit is a small code change: edit on GitHub (or locally), open a pull request, check the preview link, then merge. Merging to `master` publishes it.

| Task                                    | How                                                                                                                                                                                                                                                                                                      |
| --------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Add, remove or rename ingredients       | Update the founder's ingredient master workbook (`.xlsx`). From the project folder run `npm run catalog:import -- path/to/workbook.xlsx`, then `npm run check`, and open a pull request with the changed files in `content/catalog/products/`. The import prints how many ingredients each category has. |
| Show an INCI name                       | Fill the INCI column in the workbook without a bracketed note such as `[verify]`, then import again. Names with a note stay off the site until it is removed.                                                                                                                                            |
| Take an ingredient off the site for now | Mark it `HOLD` in the workbook's `Verification status` (Research & Traceability sheet), or delete its row, then import again.                                                                                                                                                                            |
| Hide a detail from the public site      | Set `"visibility": "internal"` for that attribute in `content/catalog/attributes.json`.                                                                                                                                                                                                                  |
| Update company details                  | `content/company.ts` (phone, address, GSTIN, WhatsApp number, social profiles, certifications and their expiry dates).                                                                                                                                                                                   |
| Change page wording                     | `content/pages/` and `content/microcopy.ts`. Check new copy against the brand rules in the README.                                                                                                                                                                                                       |
| Change where enquiry emails go          | Vercel → `NOTIFY_EMAIL_TO` (comma-separate several addresses), then redeploy. No code change.                                                                                                                                                                                                            |
| Retrieve enquiries                      | Inbox search, or **Export CSV**. For a complete copy, see [Backups](#4-backups-and-restore).                                                                                                                                                                                                             |
| Publish an article                      | Not available yet: the Resources section is waiting for founder-approved articles.                                                                                                                                                                                                                       |

An ingredient's page address comes from its name in the workbook, so renaming a row changes the address. Once the site is public, rename only when necessary. Never commit the workbook itself: its research sheet and notes are internal.

## 3. Accounts and secrets

All secrets live in **Vercel → Settings → Environment Variables**, never in the code. After changing any of them, **redeploy** (Vercel → Deployments → latest → Redeploy) because changes only apply to new deployments.

| Variable                                 | What it is                                | How to replace it                                                                                                    |
| ---------------------------------------- | ----------------------------------------- | -------------------------------------------------------------------------------------------------------------------- |
| `SMTP_PASSWORD`                          | Google Workspace app password for sending | Google Account → Security → App passwords: create a new one, paste it (no spaces), redeploy, then revoke the old one |
| `DATABASE_URL`                           | Neon database connection                  | Neon console → Roles → reset the password; check that Vercel shows the new value, then redeploy                      |
| `ADMIN_PASSWORD`                         | Inbox password                            | Any long random string (`openssl rand -base64 18`), then redeploy                                                    |
| `IP_HASH_SALT`                           | Used only for spam rate limiting          | Rarely needed; changing it just resets the rate limit                                                                |
| `NOTIFY_EMAIL_TO`, `MAIL_FROM`, `SMTP_*` | Email routing                             | See the README's Email setup section                                                                                 |
| `ALLOW_INDEXING`                         | Lets Google index the site                | Leave unset until the founder authorises release (see section 5)                                                     |

When someone leaves the team, change `ADMIN_PASSWORD` and the app password they knew.

## 4. Backups and restore

The Blueprint asks for at least daily protection of enquiries.

- **Neon keeps restore history automatically.** In the Neon console → Restore, you can return the database to an earlier point in time. Check your plan's restore window there; on a free plan it is short.
- **Full copy on demand.** From the project folder:

  ```bash
  DATABASE_URL='<value from Vercel>' npm run db:backup
  ```

  This saves every enquiry and its history to `backups/enquiries-<date>.json`. The file contains customer data: store it somewhere private, and never commit it (the folder is gitignored).

- **Spreadsheet copy.** The inbox's **Export CSV** is a quick copy for day-to-day use (it does not include the history).

Suggested routine: run `npm run db:backup` weekly until enquiry volume justifies an automated daily backup or a paid Neon plan with a longer restore window.

To restore from a JSON backup, ask a developer: the file has every column needed to re-insert the rows into an empty database created with `npm run db:migrate`.

## 5. Releasing the site

| Step                         | How                                                                                              |
| ---------------------------- | ------------------------------------------------------------------------------------------------ |
| Attach the domain            | Vercel → Settings → Domains → add `exinovia.com`, add the DNS records it shows, redeploy         |
| Let Google index the site    | Only after founder approval: set `ALLOW_INDEXING=true` in Vercel (Production), redeploy          |
| Improve email deliverability | Add a DMARC TXT record: name `_dmarc`, value `v=DMARC1; p=none; rua=mailto:contact@exinovia.com` |

## 6. Updating the database structure

New database changes arrive as files in `db/migrations/`. Before merging a pull request that adds one, run:

```bash
DATABASE_URL='<value from Vercel>' npm run db:migrate
```

It applies only the new files and is safe to run more than once. Keep `DATABASE_URL` out of `.env.local`; otherwise local testing writes into the live database.

## 7. Troubleshooting

| Symptom                                       | Likely cause and fix                                                                                                                 |
| --------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------ |
| Forms say they could not be submitted         | `DATABASE_URL` missing or the database is unreachable. Check the variable and Vercel → Logs.                                         |
| `/admin/enquiries` shows "Not found"          | `ADMIN_PASSWORD` is not set for that environment (Production and Preview are separate). Set it and redeploy.                         |
| An enquiry's email error says "Invalid login" | The app password was revoked or mistyped. Create a new one (section 3).                                                              |
| Emails arrive in spam                         | Add the DMARC record (section 5). Check that `MAIL_FROM` is the same address as `SMTP_USER`.                                         |
| Customers say they got no confirmation        | They may have given only a phone number (no email is sent then), or it is in their spam folder. Check the enquiry's delivery status. |
| A change does not appear on the site          | Environment variable changes need a redeploy; content changes need merging to `master`.                                              |
