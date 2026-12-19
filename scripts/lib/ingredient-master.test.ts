import { strToU8, zipSync } from "fflate";
import { describe, expect, it } from "vitest";
import {
  cleanCas,
  cleanInci,
  cleanSpecifications,
  cleanUses,
  convertIngredientMaster,
  formFrom,
  isValidCas,
  slugify,
} from "./ingredient-master.mjs";
import { columnIndex, decodeXml, readXlsx } from "./xlsx.mjs";

type Rows = (string | null)[][];

const header = [
  "Sr. No.",
  "Category",
  "Name",
  "INCI Name",
  "CAS Number",
  "Industries Used In",
  "Used For (Top Products)",
  "Generally Used Together With",
  "Generic Specification",
];
const workbook = (rows: Rows) => ({ "Ingredient Master": [header, ...rows] });

describe("convertIngredientMaster", () => {
  it("converts rows, links related ingredients and reports what it withheld", () => {
    const { files, report } = convertIngredientMaster(
      workbook([
        ["1", "Cosmetic", "Zinc Oxide", "Zinc Oxide", "1314-13-2", "Home Care", "", "", ""],
        [
          "2",
          "Cosmetic",
          "  Allantoin ",
          "Allantoin",
          "97-59-6",
          "Cosmetics & Personal Care, Pharmaceuticals",
          "Creams, pain balms, lotions",
          "zinc oxide, rose water",
          "White powder; assay ≥98%",
        ],
        ["3", "Essential Oils & Others", "Fengchong", "To confirm", "", "", "", "", ""],
        [null, null, null, null, null],
      ]),
    );
    expect(files.cosmetics!.products).toEqual([
      {
        slug: "allantoin",
        name: "Allantoin",
        inci: "Allantoin",
        cas: "97-59-6",
        form: "Powder",
        industries: ["cosmetics-and-personal-care", "pharmaceuticals"],
        uses: ["Creams", "lotions"],
        specifications: [
          { label: "Appearance", value: "White powder" },
          { label: "Assay", value: "≥98%" },
        ],
        formulatedWith: ["zinc-oxide"],
        alsoUsedWith: ["rose water"],
      },
      expect.objectContaining({ slug: "zinc-oxide", formulatedWith: [], alsoUsedWith: [] }),
    ]);
    expect(Object.keys(files)).toHaveLength(6);
    expect(report.held).toEqual(["Fengchong"]);
    expect(report.omittedUses).toEqual(["Allantoin: pain balms"]);
  });

  it("rejects unknown categories and names that would share a web address", () => {
    const bad = workbook([
      ["1", "Cosmetic", "Shea Butter"],
      ["2", "Cosmetic", "Shea butter"],
      ["3", "Pharma", "Lactose"],
    ]);
    expect(() => convertIngredientMaster(bad)).toThrow(
      /row 3 \(Shea butter\): same web address as "Shea Butter"[\s\S]*row 4 \(Lactose\): unknown category "Pharma"/,
    );
  });

  it("names a missing sheet or column", () => {
    expect(() => convertIngredientMaster({})).toThrow(/no sheet named "Ingredient Master"/);
    expect(() => convertIngredientMaster({ "Ingredient Master": [header.slice(0, 3)] })).toThrow(
      /no column "INCI Name"/,
    );
  });
});

describe("cleaning rules", () => {
  it("shows confirmed INCI names only", () => {
    expect(cleanInci("Sesbania Grandiflora Extract; nutrient assay required")).toBe(
      "Sesbania Grandiflora Extract",
    );
    for (const open of ["To confirm with supplier", "Multi-ingredient blend", "PEG-8 (confirm)"]) {
      expect(cleanInci(open)).toBeUndefined();
    }
  });

  it("shows CAS numbers that are confirmed and have a correct check digit", () => {
    expect(isValidCas("98-92-0")).toBe(true);
    expect(cleanCas("98-92-0")).toEqual({ cas: "98-92-0" });
    expect(cleanCas("98-92-0 (verify)")).toEqual({ withheld: "unverified" });
    expect(cleanCas("8016-03-5")).toEqual({ withheld: "invalid" });
    expect(cleanCas("Not applicable (blend)")).toEqual({ withheld: "none" });
  });

  it("leaves out health claims and working notes from the uses", () => {
    expect(cleanUses("Immunity supplements, chyawanprash, paints (restricted in EU)")).toEqual({
      uses: ["Chyawanprash", "paints"],
      omitted: ["Immunity supplements"],
    });
  });

  it("turns specification text into rows", () => {
    const rows = cleanSpecifications(
      "Pale yellow liquid; 1,8-cineole 60–70%; pH (1%) 5–7; mesh per grade; INCI per supplier label; melting point 132 °C (check local limits)",
    );
    expect(rows).toEqual([
      { label: "Appearance", value: "Pale yellow liquid" },
      { label: "1,8-cineole", value: "60–70%" },
      { label: "pH (1%)", value: "5–7" },
      { label: "Mesh size", value: "Per grade" },
      { label: "Melting point", value: "132 °C" },
    ]);
    expect(cleanSpecifications("Oleoresin: piperine ≥40%")).toEqual([
      { label: "Piperine (oleoresin)", value: "≥40%" },
    ]);
  });

  it("reads the physical form from the appearance", () => {
    expect(formFrom("White crystalline powder")).toBe("Powder");
    expect(formFrom("Colourless liquid/white solid")).toBe("Liquid or solid");
    expect(formFrom(undefined)).toBeUndefined();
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
