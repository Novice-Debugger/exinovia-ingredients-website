import { describe, expect, it } from "vitest";
import {
  EmailFileError,
  htmlToText,
  parseEml,
  parseMsg,
  parsePasted,
  parseUpload,
  splitThread,
} from "./parse";

const enc = (s: string) => new TextEncoder().encode(s);

const eml = [
  "From: Purchase Team <purchase@skincare.example>",
  "To: contact@exinovia.com",
  "Cc: Ops <ops@skincare.example>",
  "Subject: Requirement: Ceramide NP 2 kg + sample",
  "Date: Wed, 23 Dec 2026 08:50:00 +0530",
  "Message-ID: <abc123@skincare.example>",
  "In-Reply-To: <prev@exinovia.com>",
  "References: <first@exinovia.com> <prev@exinovia.com>",
  "List-Unsubscribe: <mailto:unsub@skincare.example>",
  "MIME-Version: 1.0",
  'Content-Type: multipart/mixed; boundary="outer"',
  "",
  "--outer",
  'Content-Type: multipart/alternative; boundary="inner"',
  "",
  "--inner",
  "Content-Type: text/plain; charset=utf-8",
  "",
  "Hi, we need Ceramide NP, about 2 kg.",
  "--inner",
  "Content-Type: text/html; charset=utf-8",
  "",
  "<p>Hi, we need <b>Ceramide NP</b>, about 2 kg.</p>",
  "--inner--",
  "--outer",
  'Content-Type: text/csv; name="list.csv"',
  'Content-Disposition: attachment; filename="list.csv"',
  "Content-Transfer-Encoding: base64",
  "",
  Buffer.from("name,qty\nCeramide NP,2\n").toString("base64"),
  "--outer--",
  "",
].join("\r\n");

describe("parseEml", () => {
  it("reads headers, the text part and attachments", async () => {
    const m = await parseEml(enc(eml));
    expect(m.fromName).toBe("Purchase Team");
    expect(m.fromEmail).toBe("purchase@skincare.example");
    expect(m.to).toEqual(["contact@exinovia.com"]);
    expect(m.cc).toEqual(["ops@skincare.example"]);
    expect(m.subject).toBe("Requirement: Ceramide NP 2 kg + sample");
    expect(m.date?.toISOString()).toBe("2026-12-23T03:20:00.000Z");
    expect(m.messageId).toBe("<abc123@skincare.example>");
    expect(m.inReplyTo).toBe("<prev@exinovia.com>");
    expect(m.references).toEqual(["<first@exinovia.com>", "<prev@exinovia.com>"]);
    expect(m.text).toBe("Hi, we need Ceramide NP, about 2 kg.");
    expect(m.headers["list-unsubscribe"]).toContain("unsub@");
    expect(m.attachments).toHaveLength(1);
    expect(m.attachments[0]).toMatchObject({ name: "list.csv", type: "text/csv" });
    expect(new TextDecoder().decode(m.attachments[0]!.content)).toContain("Ceramide NP,2");
  });

  it("falls back to the HTML part", async () => {
    const html = [
      "From: a@b.example",
      "Subject: Hello",
      "MIME-Version: 1.0",
      "Content-Type: text/html; charset=utf-8",
      "",
      "<div>Line one<br>Line &amp; two</div><blockquote>Quoted</blockquote>",
    ].join("\r\n");
    const m = await parseEml(enc(html));
    expect(m.text).toBe("Line one\nLine & two\n\n> Quoted");
  });
});

describe("htmlToText", () => {
  it("strips styles and decodes entities", () => {
    expect(htmlToText("<style>p{}</style><p>&#8377; 1,250&nbsp;/kg</p><p>Next</p>")).toBe(
      "\u20b9 1,250 /kg\n\nNext",
    );
  });
});

describe("parsePasted", () => {
  it("reads optional header lines", () => {
    const m = parsePasted(
      "From: Nutraceutical Maker <buy@nutra.example>\nTo: contact@exinovia.com; sales@exinovia.com\nSubject: Vitamin C 20 kg\nDate: 23 Dec 2026 17:02\n\nKindly quote for ascorbic acid.",
    );
    expect(m.fromName).toBe("Nutraceutical Maker");
    expect(m.fromEmail).toBe("buy@nutra.example");
    expect(m.to).toEqual(["contact@exinovia.com", "sales@exinovia.com"]);
    expect(m.subject).toBe("Vitamin C 20 kg");
    expect(m.date).toBeInstanceOf(Date);
    expect(m.text).toBe("Kindly quote for ascorbic acid.");
  });

  it("keeps plain text as the body", () => {
    const m = parsePasted("Please quote Allantoin 25 kg.");
    expect(m.fromEmail).toBe("");
    expect(m.text).toBe("Please quote Allantoin 25 kg.");
  });
});

describe("parseUpload", () => {
  it("routes by extension and content", async () => {
    expect((await parseUpload("mail.eml", enc(eml))).fromEmail).toBe("purchase@skincare.example");
    expect((await parseUpload("mail.txt", enc("Subject: Hi\n\nBody"))).subject).toBe("Hi");
    await expect(parseUpload("photo.png", enc("\x89PNG...."))).rejects.toThrow(EmailFileError);
    await expect(parseUpload("empty.eml", new Uint8Array())).rejects.toThrow(EmailFileError);
    await expect(parseUpload("bad.msg", enc("not an outlook file"))).rejects.toThrow(
      EmailFileError,
    );
  });

  it("parseMsg refuses garbage", () => {
    const fake = new Uint8Array(1024);
    fake.set([0xd0, 0xcf, 0x11, 0xe0, 0xa1, 0xb1, 0x1a, 0xe1]);
    expect(() => parseMsg(fake)).toThrow(EmailFileError);
  });
});

describe("splitThread", () => {
  it("splits an Outlook reply chain oldest first", () => {
    const text = [
      "BP grade please, and also price for Zinc gluconate 5 kg.",
      "",
      "Regards",
      "",
      "From: Exinovia <contact@exinovia.com>",
      "Sent: 23 December 2026 18:10",
      "To: Nutraceutical Maker <buy@nutra.example>",
      "Subject: RE: Vitamin C 20 kg",
      "",
      "Thank you, we will share the price by tomorrow. Do you need IP or BP grade?",
      "",
      "-----Original Message-----",
      "From: Nutraceutical Maker <buy@nutra.example>",
      "Sent: 23 December 2026 17:02",
      "To: contact@exinovia.com",
      "Subject: Vitamin C 20 kg",
      "",
      "Kindly quote for ascorbic acid IP/BP grade, 20 kg, with COA. Delivery to Indore.",
    ].join("\n");
    const parts = splitThread({
      fromName: "Nutraceutical Maker",
      fromEmail: "buy@nutra.example",
      date: new Date("2026-12-24T03:50:00Z"),
      text,
    });
    expect(parts).toHaveLength(3);
    expect(parts[0]).toMatchObject({
      fromEmail: "buy@nutra.example",
      date: "23 December 2026 17:02",
      forwarded: false,
    });
    expect(parts[0]!.text).toMatch(/^Kindly quote/);
    expect(parts[1]).toMatchObject({ fromName: "Exinovia", fromEmail: "contact@exinovia.com" });
    expect(parts[1]!.text).toMatch(/^Thank you/);
    expect(parts[2]!.text).toBe(
      "BP grade please, and also price for Zinc gluconate 5 kg.\n\nRegards",
    );
    expect(parts[2]!.date).toBe("2026-12-24T03:50:00.000Z");
  });

  it("splits Gmail forwards and quoted replies", () => {
    const text = [
      "Hi team, sharing this with you.",
      "",
      "---------- Forwarded message ---------",
      "From: Haircare Brand <buyer@haircare.example>",
      "Date: Tue, 23 Dec 2026 at 10:00",
      "Subject: Requirement",
      "To: <partner@partner.example>",
      "",
      "Dear sir, we need Allantoin.",
      "",
      "On Mon, 22 Dec 2026 at 09:00, Partner <partner@partner.example> wrote:",
      "> Do you need anything?",
      "> Thanks",
    ].join("\n");
    const parts = splitThread({ fromName: "Partner", fromEmail: "partner@partner.example", text });
    expect(parts.map((p) => p.fromEmail)).toEqual([
      "partner@partner.example",
      "buyer@haircare.example",
      "partner@partner.example",
    ]);
    expect(parts[0]!.text).toBe("Do you need anything?\nThanks");
    expect(parts[0]!.date).toBe("Mon, 22 Dec 2026 at 09:00");
    expect(parts[1]!.forwarded).toBe(true);
    expect(parts[1]!.text).toBe("Dear sir, we need Allantoin.");
  });
});
