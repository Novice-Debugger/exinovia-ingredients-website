#!/usr/bin/env node
// Writes a full JSON copy of the enquiry tables to backups/ (gitignored, contains customer data).
// Usage: DATABASE_URL='postgresql://...' npm run db:backup
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { neon } from "@neondatabase/serverless";

const url = process.env.DATABASE_URL;
if (!url) {
  console.error("DATABASE_URL is not set.");
  process.exit(1);
}
const sql = neon(url);

const [enquiries, events, migrations, sequence] = await Promise.all([
  sql`SELECT * FROM enquiries ORDER BY id`,
  sql`SELECT * FROM enquiry_events ORDER BY id`,
  sql`SELECT * FROM schema_migrations ORDER BY name`,
  sql`SELECT last_value, is_called FROM enquiry_reference_seq`,
]);

const takenAt = new Date();
const dir = join(process.cwd(), "backups");
mkdirSync(dir, { recursive: true });
const file = join(dir, `enquiries-${takenAt.toISOString().replace(/[:.]/g, "-")}.json`);
writeFileSync(
  file,
  JSON.stringify(
    {
      takenAt: takenAt.toISOString(),
      referenceSequence: sequence[0],
      migrations,
      enquiries,
      enquiryEvents: events,
    },
    null,
    2,
  ),
  { mode: 0o600 },
);
console.log(`Saved ${enquiries.length} enquiries and ${events.length} history entries to ${file}`);
