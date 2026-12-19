#!/usr/bin/env node
// Rebuilds content/catalog/products/ from the founder's ingredient master workbook.
// Usage: npm run catalog:import -- path/to/Exinovia_Ingredients_Master.xlsx
// Then run `npm run check` and review the diff before committing. Do not commit the workbook:
// its notes are internal.
import { readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { convertIngredientMaster } from "./lib/ingredient-master.mjs";
import { readXlsx } from "./lib/xlsx.mjs";

const file = process.argv[2];
if (!file) {
  console.error("Usage: npm run catalog:import -- path/to/ingredient-master.xlsx");
  process.exit(1);
}

let result;
try {
  result = convertIngredientMaster(readXlsx(readFileSync(file)));
} catch (error) {
  console.error(error instanceof Error ? error.message : error);
  process.exit(1);
}

const dir = join(process.cwd(), "content/catalog/products");
for (const existing of readdirSync(dir).filter((f) => f.endsWith(".json"))) {
  rmSync(join(dir, existing));
}
let total = 0;
for (const [category, data] of Object.entries(result.files)) {
  writeFileSync(join(dir, `${category}.json`), `${JSON.stringify(data, null, 2)}\n`);
  total += data.products.length;
  console.log(`${category}: ${data.products.length}`);
}

const { report } = result;
const list = (title, items) => {
  if (items.length) console.log(`\n${title} (${items.length}):\n  ${items.join("\n  ")}`);
};
console.log(`\n${total} ingredients written.`);
list("Not listed (on hold, disputed or duplicated in the workbook)", report.held);
list("No INCI name shown (unconfirmed or a blend)", report.withoutInci);
list("No CAS number shown: marked for verification", report.casUnverified);
list("No CAS number shown: the check digit is wrong", report.casInvalid);
list("Health-related uses left out", report.omittedUses);
console.log("\nNext: npm run check, then review the diff.");
