import { afterEach, describe, expect, it } from "vitest";
import { getEnquiryStore, StoreConfigError } from "./index";

const reset = () => {
  delete (globalThis as { __exinoviaEnquiryStore?: unknown }).__exinoviaEnquiryStore;
};

describe("getEnquiryStore", () => {
  afterEach(reset);

  it("uses the admin database (PGlite) in development", () => {
    reset();
    expect(getEnquiryStore({ NODE_ENV: "development" }).backend).toBe("postgres");
  });

  it("refuses to run production without a database", () => {
    reset();
    expect(() => getEnquiryStore({ NODE_ENV: "production" })).toThrow(StoreConfigError);
  });

  it("uses Postgres when DATABASE_URL is set", () => {
    reset();
    const store = getEnquiryStore({
      NODE_ENV: "production",
      DATABASE_URL: "postgresql://user:pass@host.neon.tech/db",
    });
    expect(store.backend).toBe("postgres");
  });
});
