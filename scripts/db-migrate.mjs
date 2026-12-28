#!/usr/bin/env node
// Applies db/migrations/*.sql in order, once each. Usage: DATABASE_URL=... npm run db:migrate
// With --if-configured (used by `npm run build`, so every Vercel deploy brings the database up to
// date first) it skips quietly when DATABASE_URL is not set, e.g. local builds.
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { neon } from "@neondatabase/serverless";

const url = process.env.DATABASE_URL;
if (!url) {
  if (process.argv.includes("--if-configured")) {
    console.log("db:migrate skipped (DATABASE_URL is not set)");
    process.exit(0);
  }
  console.error("DATABASE_URL is not set.");
  process.exit(1);
}
// When the website and the CRM are two Vercel projects sharing one database, both build on every
// push. Only the CRM project applies migrations, so the two builds never race on the same one.
if (process.argv.includes("--if-configured") && process.env.SITE_PART?.trim() === "website") {
  console.log("db:migrate skipped (the CRM project applies migrations)");
  process.exit(0);
}
const sql = neon(url);
const dir = join(process.cwd(), "db", "migrations");

await sql`CREATE TABLE IF NOT EXISTS schema_migrations (name TEXT PRIMARY KEY, applied_at TIMESTAMPTZ NOT NULL DEFAULT now())`;
const applied = new Set((await sql`SELECT name FROM schema_migrations`).map((row) => row.name));

for (const file of readdirSync(dir)
  .filter((f) => f.endsWith(".sql"))
  .sort()) {
  if (applied.has(file)) continue;
  // Statements are separated by blank-line-terminated semicolons; no functions or DO blocks are used.
  const statements = readFileSync(join(dir, file), "utf8")
    .split(/;\s*\n/)
    .map((s) => s.replace(/^\s*--.*$/gm, "").trim())
    .filter(Boolean);
  await sql.transaction([
    ...statements.map((s) => sql.query(s)),
    sql`INSERT INTO schema_migrations (name) VALUES (${file})`,
  ]);
  console.log(`applied ${file} (${statements.length} statements)`);
}
console.log("migrations up to date");
