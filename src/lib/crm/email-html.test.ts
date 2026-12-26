import { describe, expect, it } from "vitest";
import { inlineImages, keepableHtml, sanitizeEmailHtml } from "./email-html";
import { parseEml } from "./mail/parse";

describe("email formatting", () => {
  it("keeps tables and styling but removes anything that could run", () => {
    const clean = sanitizeEmailHtml(`
      <style>.x{color:red}</style>
      <p class="x" style="font-weight:bold" onclick="steal()">Dear Team,</p>
      <script>alert(1)</script>
      <table border="1" cellpadding="4"><tr><th colspan="2">Product Name</th></tr>
        <tr><td>Carbamide Peroxide</td><td>1275 INR/Kg + Tax</td></tr></table>
      <a href="javascript:alert(1)">bad</a> <a href="https://example.com">good</a>
      <img src="x" onerror="steal()"> <iframe src="https://evil.example"></iframe>
      <form action="https://evil.example"><input name="p"></form>
      <img src="data:text/html;base64,PHNjcmlwdD4=">`);
    expect(clean).toContain("<table");
    expect(clean).toContain('colspan="2"');
    expect(clean).toContain("1275 INR/Kg + Tax");
    expect(clean).toContain("font-weight:bold");
    expect(clean).toContain(".x{color:red}");
    expect(clean).not.toMatch(
      /<script|onclick|onerror|javascript:|<iframe|<form|<input|data:text/i,
    );
    expect(clean).toContain('href="https://example.com" target="_blank" rel="noopener noreferrer"');
  });

  it("puts pictures sent inside the email into it, within size limits", () => {
    const html = '<img src="cid:logo@x"><img src="cid:big@x"><img src="cid:missing@x">';
    const out = inlineImages(html, [
      { contentId: "<logo@x>", type: "image/png", content: new Uint8Array([1, 2, 3]) },
      { contentId: "<big@x>", type: "image/png", content: new Uint8Array(300_000) },
    ]);
    expect(out).toContain('src="data:image/png;base64,AQID"');
    expect(out).toContain("cid:big@x");
    expect(out).toContain("cid:missing@x");
    expect(keepableHtml("  ")).toBe("");
    expect(keepableHtml("x".repeat(1_000_000))).toBe("");
  });

  it("reads the HTML part of an email with its inline logo", async () => {
    const eml = [
      "From: Sales <sales@example.in>",
      "To: contact@exinovia.com",
      "Subject: Offer",
      "Message-ID: <offer-1@example.in>",
      "MIME-Version: 1.0",
      'Content-Type: multipart/related; boundary="b1"',
      "",
      "--b1",
      "Content-Type: text/html; charset=utf-8",
      "",
      '<p>Dear Team,</p><table><tr><td>Urea</td><td>25 kg</td></tr></table><img src="cid:logo1">',
      "--b1",
      "Content-Type: image/png",
      "Content-ID: <logo1>",
      "Content-Transfer-Encoding: base64",
      "Content-Disposition: inline",
      "",
      "AQID",
      "--b1--",
      "",
    ].join("\r\n");
    const message = await parseEml(new TextEncoder().encode(eml));
    expect(message.text).toContain("Dear Team");
    expect(message.html).toContain("<table>");
    expect(message.html).toContain("data:image/png;base64,AQID");
    expect(message.attachments).toHaveLength(0);
  });
});
