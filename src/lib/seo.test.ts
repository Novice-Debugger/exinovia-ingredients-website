import { describe, expect, it } from "vitest";
import { pageMetadata } from "./seo";

describe("pageMetadata", () => {
  it("omits the title key when no title is given, so the layout's default title applies", () => {
    const metadata = pageMetadata({ description: "d", path: "/" });
    expect("title" in metadata).toBe(false);
  });

  it("sets the page title when given", () => {
    expect(pageMetadata({ title: "About", description: "d", path: "/about" }).title).toBe("About");
  });
});
