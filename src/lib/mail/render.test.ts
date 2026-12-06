import { describe, expect, it } from "vitest";
import { escapeHtml, renderEmailLayout } from "./render";

describe("email rendering", () => {
  it("escapes HTML special characters", () => {
    expect(escapeHtml(`<a href="x">'&'</a>`)).toBe(
      "&lt;a href=&quot;x&quot;&gt;&#39;&amp;&#39;&lt;/a&gt;",
    );
  });

  it("escapes user values inside the layout and keeps line breaks", () => {
    const html = renderEmailLayout({
      title: "T",
      intro: "I",
      footer: "F",
      sections: [{ heading: "Customer", rows: [["Notes", "<b>hi</b>\nthere"]] }],
    });
    expect(html).toContain("&lt;b&gt;hi&lt;/b&gt;<br>there");
  });
});
