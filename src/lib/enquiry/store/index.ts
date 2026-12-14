import { createMemoryStore } from "./memory";
import { createPostgresStore } from "./postgres";
import { StoreConfigError, type EnquiryStore } from "./types";

export { StoreConfigError, type EnquiryStore } from "./types";

type Env = Record<string, string | undefined>;

const globalForStore = globalThis as typeof globalThis & { __exinoviaEnquiryStore?: EnquiryStore };

/**
 * Postgres when DATABASE_URL is set (Neon via the Vercel integration sets it automatically).
 * Otherwise an in-memory store for development, refused in production so enquiries are never kept
 * only in a function's memory.
 */
export function getEnquiryStore(env: Env = process.env): EnquiryStore {
  if (globalForStore.__exinoviaEnquiryStore) return globalForStore.__exinoviaEnquiryStore;
  const databaseUrl = env.DATABASE_URL?.trim();
  let store: EnquiryStore;
  if (databaseUrl) {
    store = createPostgresStore(databaseUrl);
  } else if (env.NODE_ENV === "production" && env.ALLOW_MEMORY_STORE !== "true") {
    throw new StoreConfigError("DATABASE_URL is not set. Enquiries need a database in production.");
  } else {
    store = createMemoryStore();
  }
  globalForStore.__exinoviaEnquiryStore = store;
  return store;
}
