import { getDb } from "@/lib/admin/db";
import { createSqlStore } from "./sql";
import { StoreConfigError, type EnquiryStore } from "./types";

export { StoreConfigError, type EnquiryStore } from "./types";

type Env = Record<string, string | undefined>;

const globalForStore = globalThis as typeof globalThis & { __exinoviaEnquiryStore?: EnquiryStore };

/**
 * The enquiry register lives in the admin database, so the CRM sees every enquiry: Postgres on Neon
 * when DATABASE_URL is set (the Vercel integration sets it), otherwise PGlite in development.
 * Production without a database is refused, so enquiries are never kept only in memory.
 */
export function getEnquiryStore(env: Env = process.env): EnquiryStore {
  if (globalForStore.__exinoviaEnquiryStore) return globalForStore.__exinoviaEnquiryStore;
  if (
    !env.DATABASE_URL?.trim() &&
    env.NODE_ENV === "production" &&
    env.ALLOW_MEMORY_STORE !== "true"
  )
    throw new StoreConfigError("DATABASE_URL is not set. Enquiries need a database in production.");
  const store = createSqlStore(() => getDb(env));
  globalForStore.__exinoviaEnquiryStore = store;
  return store;
}
