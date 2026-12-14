import { readdirSync, readFileSync, statSync } from "node:fs";
import { join, relative } from "node:path";
import { describe, expect, it } from "vitest";

/** Every source file whose text can reach the website. */
function sourceFiles(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const path = join(dir, name);
    if (statSync(path).isDirectory()) return sourceFiles(path);
    return /\.(ts|tsx|json)$/.test(name) && !/\.test\.tsx?$/.test(name) ? [path] : [];
  });
}

describe("website copy", () => {
  const root = join(__dirname, "..");
  const files = [...sourceFiles(join(root, "content")), ...sourceFiles(join(root, "src"))];

  it("never offers customised or adaptable packaging, which Exinovia does not provide", () => {
    const claim = /\b(customi[sz]ed|customi[sz]able|adaptable|flexible) packaging/i;
    const offending = files
      .filter((file) =>
        readFileSync(file, "utf8")
          .split("\n")
          // Comments may explain why the claim was removed.
          .some((line) => claim.test(line) && !/^\s*(\/\/|\*|\/\*)/.test(line)),
      )
      .map((file) => relative(root, file));
    expect(offending).toEqual([]);
  });
});
