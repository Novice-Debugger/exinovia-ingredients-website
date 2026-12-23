import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { neon } from "@neondatabase/serverless";

/**
 * Database access for the admin (users, sessions, suppliers). Production uses Postgres on Neon
 * (DATABASE_URL). Without DATABASE_URL, development and tests use PGlite, a full Postgres running
 * in-process, so the same SQL runs everywhere. Production refuses to start without a database.
 *
 * Queries are written with the `sql` tag, which turns interpolated values into parameters.
 */

export interface Query {
  text: string;
  params: unknown[];
}

export type Row = Record<string, unknown>;

export interface Db {
  readonly backend: "postgres" | "pglite";
  query<T extends Row = Row>(query: Query): Promise<T[]>;
  /** Runs the queries in one transaction: all apply or none do. */
  batch(queries: Query[]): Promise<Row[][]>;
}

/** A value spliced into the SQL text as is (identifiers, fragments built from other `sql` tags). */
class Raw {
  constructor(readonly query: Query) {}
}

/** Tagged template: sql`SELECT * FROM t WHERE id = ${id}` → { text: "... $1", params: [id] }. */
export function sql(strings: TemplateStringsArray, ...values: unknown[]): Query {
  let text = strings[0] ?? "";
  const params: unknown[] = [];
  values.forEach((value, index) => {
    if (value instanceof Raw) {
      // Renumber the fragment's own parameters after ours.
      text += value.query.text.replace(/\$(\d+)/g, (_, n) => `$${Number(n) + params.length}`);
      params.push(...value.query.params);
    } else {
      params.push(value);
      text += `$${params.length}`;
    }
    text += strings[index + 1] ?? "";
  });
  return { text, params };
}

/** Embeds one `sql` fragment in another, e.g. an optional WHERE clause. */
export const fragment = (query: Query) => new Raw(query);

/** Joins fragments with a separator (e.g. " AND "). */
export function joinSql(queries: Query[], separator: string): Query {
  return queries.reduce<Query>(
    (all, query, index) =>
      index === 0
        ? query
        : sql`${fragment(all)}${fragment({ text: separator, params: [] })}${fragment(query)}`,
    { text: "", params: [] },
  );
}

function neonDb(url: string): Db {
  const client = neon(url);
  return {
    backend: "postgres",
    query: async <T extends Row>(q: Query) => (await client.query(q.text, q.params)) as T[],
    batch: async (queries) =>
      (await client.transaction(queries.map((q) => client.query(q.text, q.params)))) as Row[][],
  };
}

type PGliteInstance = import("@electric-sql/pglite").PGlite;

/**
 * Applies db/migrations/*.sql once each, as scripts/db-migrate.mjs does in production. Used for
 * PGlite only (development and tests), so the bundler is told not to trace these file reads.
 */
export async function migrate(db: Db, dir = join(process.cwd(), "db", "migrations")) {
  await db.query(
    sql`CREATE TABLE IF NOT EXISTS schema_migrations (name TEXT PRIMARY KEY, applied_at TIMESTAMPTZ NOT NULL DEFAULT now())`,
  );
  const applied = new Set(
    (await db.query<{ name: string }>(sql`SELECT name FROM schema_migrations`)).map((r) => r.name),
  );
  for (const file of readdirSync(/* turbopackIgnore: true */ dir)
    .filter((f) => f.endsWith(".sql"))
    .sort()) {
    if (applied.has(file)) continue;
    const statements = readFileSync(
      /* turbopackIgnore: true */ join(/* turbopackIgnore: true */ dir, file),
      "utf8",
    )
      .split(/;\s*\n/)
      .map((s) => s.replace(/^\s*--.*$/gm, "").trim())
      .filter(Boolean)
      .map((text) => ({ text, params: [] }));
    await db.batch([...statements, sql`INSERT INTO schema_migrations (name) VALUES (${file})`]);
  }
}

/** An in-process Postgres with every migration applied (development and tests). */
export async function createPGliteDb(): Promise<Db> {
  const { PGlite } = await import("@electric-sql/pglite");
  const pg: PGliteInstance = new PGlite();
  const db: Db = {
    backend: "pglite",
    query: async <T extends Row>(q: Query) => (await pg.query<T>(q.text, q.params)).rows,
    batch: (queries) =>
      pg.transaction(async (tx) => {
        const results: Row[][] = [];
        for (const q of queries) results.push((await tx.query<Row>(q.text, q.params)).rows);
        return results;
      }),
  };
  await migrate(db);
  return db;
}

const globalForDb = globalThis as typeof globalThis & { __exinoviaAdminDb?: Promise<Db> };

export class DatabaseConfigError extends Error {
  constructor() {
    super("DATABASE_URL is not set. The admin needs a database in production.");
    this.name = "DatabaseConfigError";
  }
}

/** The admin database: Neon when DATABASE_URL is set, otherwise PGlite outside production. */
export function getDb(env: Record<string, string | undefined> = process.env): Promise<Db> {
  if (!globalForDb.__exinoviaAdminDb) {
    const url = env.DATABASE_URL?.trim();
    if (url) globalForDb.__exinoviaAdminDb = Promise.resolve(neonDb(url));
    else if (env.NODE_ENV === "production" && env.ALLOW_MEMORY_STORE !== "true")
      return Promise.reject(new DatabaseConfigError());
    else globalForDb.__exinoviaAdminDb = createPGliteDb();
  }
  return globalForDb.__exinoviaAdminDb;
}

/** Tests: use a fresh database. */
export function setDbForTests(db: Db | undefined) {
  globalForDb.__exinoviaAdminDb = db ? Promise.resolve(db) : undefined;
}
