#!/usr/bin/env node
// Rebuilds content/catalog/products/ from the founder's ingredient master workbook.
// Usage: npm run catalog:import -- path/to/Exinovia_Ingredients_Master.xlsx
// Then run `npm run check` and review the diff before committing. Do not commit the workbook:
// its research tab and notes are internal.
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
let withInci = 0;
for (const [segment, data] of Object.entries(result.files)) {
  writeFileSync(join(dir, `${segment}.json`), `${JSON.stringify(data, null, 2)}\n`);
  total += data.products.length;
  withInci += data.products.filter((p) => p.attributes?.inci).length;
  console.log(`${segment}: ${data.products.length}`);
}
console.log(`\n${total} ingredients written; ${withInci} show an INCI name.`);
console.log(`${result.flaggedInci} INCI names still marked for verification are not shown.`);
if (result.held.length) {
  console.log(`${result.held.length} on hold, not listed: ${result.held.join("; ")}`);
}
console.log("\nNext: npm run check, then review the diff.");
