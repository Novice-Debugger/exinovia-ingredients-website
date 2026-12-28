import { describe, expect, it } from "vitest";
import { getIngredientMatcher } from "@/lib/admin/supplier-query";
import { getCatalog } from "@/lib/catalog";
import { crmMatchNames } from "./crm-names";

describe("approved alternative names (content/catalog/aliases.json)", () => {
  it("shows public names on the website and keeps CRM-only names off it", () => {
    const cctg = getCatalog().products.find(
      (p) => p.name === "Caprylic Capric Triglyceride (CCTG)",
    );
    expect(cctg?.aka).toContain("CCTG");
    const garcinia = getCatalog().products.find((p) => p.name === "Garcinia Cambogia Extract");
    expect(garcinia?.aka).toEqual(["Garcinia Extract"]);
    expect(JSON.stringify(getCatalog().products)).not.toContain("Combogia");
    expect(crmMatchNames().get(garcinia!.slug)).toEqual(["Garcinia Combogia Extract"]);
  });

  it("lets the CRM recognise both kinds of name", () => {
    const m = getIngredientMatcher();
    expect(m.resolve("Tippa Theega")?.name).toBe("Giloy Extract (5%)");
    expect(m.resolve("garcinia combogia extract")?.name).toBe("Garcinia Cambogia Extract");
    expect(m.resolve("2Na EDTA")?.name).toBe("Disodium EDTA");
    expect(m.resolve("Something Unknown")?.slug).toBeUndefined();
  });
});
