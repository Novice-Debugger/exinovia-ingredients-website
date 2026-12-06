import { describe, expect, it } from "vitest";
import { MailConfigError, readMailSettings } from "./config";

describe("readMailSettings", () => {
  it("defaults to the console provider in development", () => {
    const settings = readMailSettings({ NODE_ENV: "development" });
    expect(settings.provider.MAIL_PROVIDER).toBe("console");
    expect(settings.recipients).toHaveLength(1);
  });

  it("parses SMTP settings and comma-separated recipients", () => {
    const settings = readMailSettings({
      NODE_ENV: "production",
      MAIL_PROVIDER: "smtp",
      SMTP_HOST: "smtp.gmail.com",
      SMTP_PORT: "587",
      SMTP_USER: "me@gmail.com",
      SMTP_PASSWORD: "secret",
      MAIL_FROM: "Site <me@gmail.com>",
      NOTIFY_EMAIL_TO: "a@example.com, b@example.com",
    });
    expect(settings.recipients).toEqual(["a@example.com", "b@example.com"]);
    expect(settings.provider).toMatchObject({ MAIL_PROVIDER: "smtp", SMTP_PORT: 587 });
  });

  it("refuses unsafe or incomplete production configuration", () => {
    expect(() => readMailSettings({ NODE_ENV: "production" })).toThrow(MailConfigError);
    expect(() => readMailSettings({ NODE_ENV: "production", MAIL_PROVIDER: "console" })).toThrow(
      /drop real enquiries/,
    );
    expect(() =>
      readMailSettings({
        NODE_ENV: "production",
        MAIL_PROVIDER: "resend",
        MAIL_FROM: "x@y.co",
        NOTIFY_EMAIL_TO: "a@b.co",
      }),
    ).toThrow(/RESEND_API_KEY/);
    expect(() =>
      readMailSettings({
        MAIL_PROVIDER: "resend",
        RESEND_API_KEY: "k",
        MAIL_FROM: "x@y.co",
        NOTIFY_EMAIL_TO: "nope",
      }),
    ).toThrow(/valid email/);
  });
});
