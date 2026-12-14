import { strToU8, zipSync } from "fflate";
import { describe, expect, it } from "vitest";
import { convertIngredientMaster, slugify } from "./ingredient-master.mjs";
import { columnIndex, decodeXml, readXlsx } from "./xlsx.mjs";

type Rows = (string | null)[][];

const masterHeader = [
  "Sr. No.",
  "Category of Ingredient",
  "Name of Ingredient",
  "INCI Name of the Ingredient",
  "Natural / Ideal / Base Form",
];
const researchHeader = ["Master Sr. No.", "Original Sr. No.", "Verification status"];

function workbook(master: Rows, research: Rows) {
  return {
    "Ingredient Master": [masterHeader, ...master],
    "Research & Traceability": [researchHeader, ...research],
  };
}

describe("convertIngredientMaster", () => {
  const sheets = workbook(
    [
      ["1", "Cosmetic", "Almond Oil (BP)", "Prunus Amygdalus Dulcis (Sweet Almond) Oil", "Oil"],
      ["2", "Essential Oils", "Ajwain Oil", "Trachyspermum Ammi Seed Oil [verify]", "Oil"],
      ["3", "Vitamins", "Vitamin K2 – Spirulina Extract", "Spirulina Platensis Extract", "Powder"],
      ["4", "Herbal Extract", "Curcumin – 95% curcuminoids", "", "Powder"],
      ["5", "cosmetic", "  Acetone  ", "Acetone", "Liquid"],
      [null, null, null, null, null],
    ],
    [
      ["1", "1", "Catalogue + indicative technical classification; verify grade"],
      ["2", "289", "Supplier verification required"],
      ["3", "500", "HOLD — identity/specification unresolved"],
      ["4", "12", "Supplier verification required"],
      ["5", "7", "Catalogue + indicative technical classification; verify grade"],
    ],
  );

  it("writes one file per segment, sorted by name, with only confirmed INCI names", () => {
    const { files, held, flaggedInci } = convertIngredientMaster(sheets);
    expect(files["cosmetics-personal-care"]).toEqual({
      category: "cosmetics-personal-care",
      products: [
        { slug: "acetone", name: "Acetone", attributes: { inci: "Acetone" } },
        {
          slug: "almond-oil-bp",
          name: "Almond Oil (BP)",
          attributes: { inci: "Prunus Amygdalus Dulcis (Sweet Almond) Oil" },
        },
      ],
    });
    // A bracketed note means the INCI name is not confirmed yet, so it is left out.
    expect(files["essential-oils"]!.products).toEqual([{ slug: "ajwain-oil", name: "Ajwain Oil" }]);
    expect(files["herbal-extracts"]!.products).toEqual([
      { slug: "curcumin-95-curcuminoids", name: "Curcumin – 95% curcuminoids" },
    ]);
    expect(flaggedInci).toBe(1);
    // Rows the workbook puts on hold are not listed.
    expect(held).toEqual(["Vitamin K2 – Spirulina Extract"]);
    expect(files.vitamins!.products).toEqual([]);
    expect(Object.keys(files)).toHaveLength(6);
  });

  it("rejects unknown categories and names that would share a web address", () => {
    const bad = workbook(
      [
        ["1", "Cosmetic", "Shea Butter", "", ""],
        ["2", "Cosmetic", "Shea butter", "", ""],
        ["3", "Pharma", "Lactose", "", ""],
      ],
      [],
    );
    expect(() => convertIngredientMaster(bad)).toThrow(
      /row 3 \(Shea butter\): same web address as "Shea Butter"[\s\S]*row 4 \(Lactose\): unknown category "Pharma"/,
    );
  });

  it("names a missing sheet or column", () => {
    expect(() => convertIngredientMaster({ "Ingredient Master": [masterHeader] })).toThrow(
      /no sheet named "Research & Traceability"/,
    );
    const noInci = workbook([], []);
    noInci["Ingredient Master"][0] = masterHeader.slice(0, 3);
    expect(() => convertIngredientMaster(noInci)).toThrow(
      /no column "INCI Name of the Ingredient"/,
    );
  });

  it("makes readable slugs", () => {
    expect(slugify("Vitamin B7 (Biotin) – Agati Extract")).toBe("vitamin-b7-biotin-agati-extract");
    expect(slugify("Melt & Pour Soap Base")).toBe("melt-and-pour-soap-base");
    expect(slugify("Crème Base")).toBe("creme-base");
  });
});

describe("readXlsx", () => {
  it("reads shared, inline and numeric cells by position", () => {
    const xml = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>';
    const bytes = zipSync({
      "xl/workbook.xml": strToU8(
        `${xml}<workbook xmlns:r="r"><sheets><sheet name="Data &amp; Notes" sheetId="1" r:id="rId1"/></sheets></workbook>`,
      ),
      "xl/_rels/workbook.xml.rels": strToU8(
        `${xml}<Relationships><Relationship Id="rId1" Type="worksheet" Target="worksheets/sheet1.xml"/></Relationships>`,
      ),
      "xl/sharedStrings.xml": strToU8(
        `${xml}<sst><si><t>Name</t></si><si><r><t>Rose </t></r><r><t xml:space="preserve">Oil &lt;BP&gt;</t></r></si></sst>`,
      ),
      "xl/worksheets/sheet1.xml": strToU8(
        `${xml}<worksheet><sheetData>` +
          '<row r="1"><c r="A1" t="s"><v>0</v></c></row>' +
          '<row r="3"><c r="A3" t="s"><v>1</v></c><c r="C3"><v>42</v></c><c r="D3" t="inlineStr"><is><t>x</t></is></c><c r="E3"/></row>' +
          "</sheetData></worksheet>",
      ),
    });
    expect(readXlsx(bytes)).toEqual({
      "Data & Notes": [["Name"], [], ["Rose Oil <BP>", null, "42", "x", null]],
    });
  });

  it("decodes references and column letters", () => {
    expect(decodeXml("a &amp; b &#8211; &#x2013;")).toBe("a & b – –");
    expect(columnIndex("A1")).toBe(0);
    expect(columnIndex("AA10")).toBe(26);
  });
});
