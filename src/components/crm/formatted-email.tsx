"use client";

import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { cn } from "@/lib/utils";

/** True when the email loads pictures from the web (hidden until "Show pictures"). */
const remotePictures = (html: string) =>
  /<img[^>]+src=["']?https?:/i.test(html) || /url\(\s*["']?https?:/i.test(html);

function frameDocument(html: string, showPictures: boolean) {
  // No scripts, no fetching except pictures: from inside the email, and from the web only when
  // asked, so opening an email does not tell the sender it was read.
  const policy = [
    "default-src 'none'",
    "style-src 'unsafe-inline'",
    `img-src data:${showPictures ? " https: http:" : ""}`,
    "font-src data:",
  ].join("; ");
  return `<!doctype html><html><head><meta charset="utf-8">
<meta http-equiv="Content-Security-Policy" content="${policy}">
<base target="_blank">
<style>
html,body{margin:0;padding:0;background:#fff}
body{font-family:Calibri,"Segoe UI",Arial,sans-serif;font-size:14px;line-height:1.45;color:#1f2a44;overflow-wrap:anywhere;overflow-x:auto}
img{max-width:100%;height:auto}
pre{white-space:pre-wrap}
a{color:#1f4e8c}
</style></head><body>${html}</body></html>`;
}

/**
 * The email as its sender formatted it, in a sandboxed frame (no scripts can run), with a switch
 * to the plain text where the words the CRM read are highlighted.
 */
export function FormattedEmail({
  html,
  plain,
  title,
}: {
  /** Cleaned on the server. */
  html: string;
  /** The plain-text view, with read words highlighted. */
  plain: ReactNode;
  title: string;
}) {
  const [view, setView] = useState<"formatted" | "plain">("formatted");
  const [pictures, setPictures] = useState(false);
  const [height, setHeight] = useState(120);
  const frame = useRef<HTMLIFrameElement>(null);
  const hasPictures = remotePictures(html);

  const measure = useCallback(() => {
    const doc = frame.current?.contentDocument;
    if (!doc?.documentElement) return;
    setHeight(Math.max(60, Math.ceil(doc.documentElement.scrollHeight) + 4));
  }, []);

  useEffect(() => {
    if (view !== "formatted") return;
    const iframe = frame.current;
    if (!iframe) return;
    let observer: ResizeObserver | undefined;
    const onLoad = () => {
      measure();
      const body = iframe.contentDocument?.body;
      if (body && typeof ResizeObserver !== "undefined") {
        observer?.disconnect();
        observer = new ResizeObserver(measure);
        observer.observe(body);
      }
      // Pictures load after the page: measure again as each one arrives.
      iframe.contentDocument
        ?.querySelectorAll("img")
        .forEach((img) => img.addEventListener("load", measure, { once: true }));
    };
    iframe.addEventListener("load", onLoad);
    if (iframe.contentDocument?.readyState === "complete") onLoad();
    return () => {
      iframe.removeEventListener("load", onLoad);
      observer?.disconnect();
    };
  }, [view, pictures, html, measure]);

  const tab = (value: "formatted" | "plain", label: string) => (
    <button
      type="button"
      onClick={() => setView(value)}
      aria-pressed={view === value}
      className={cn(
        "rounded-full px-3 py-1 text-xs font-semibold",
        view === value ? "bg-crm-navy text-white" : "text-crm-body hover:bg-crm-hover",
      )}
    >
      {label}
    </button>
  );

  return (
    <div className="flex flex-col gap-2">
      <div className="flex flex-wrap items-center gap-2">
        <div
          role="group"
          aria-label="How to show this email"
          className="inline-flex gap-1 rounded-full border border-crm-line p-0.5"
        >
          {tab("formatted", "As sent")}
          {tab("plain", "Plain text · read words highlighted")}
        </div>
        {view === "formatted" && hasPictures && !pictures && (
          <p className="text-xs text-crm-muted">
            Pictures from the web are hidden.{" "}
            <button
              type="button"
              onClick={() => setPictures(true)}
              className="font-semibold text-primary underline"
            >
              Show pictures
            </button>
          </p>
        )}
      </div>
      {view === "formatted" ? (
        <iframe
          key={pictures ? "pictures" : "plain"}
          ref={frame}
          title={title}
          srcDoc={frameDocument(html, pictures)}
          // Same origin only so the page can measure its height; scripts stay off.
          sandbox="allow-same-origin allow-popups allow-popups-to-escape-sandbox"
          referrerPolicy="no-referrer"
          className="w-full rounded-[6px] border-0 bg-white"
          style={{ height }}
        />
      ) : (
        plain
      )}
    </div>
  );
}
