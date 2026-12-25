"use client";

import { useEffect, useState } from "react";

const EVENT = "crm:toast";

/** Shows a short confirmation, even when the form that sent it has gone from the page. */
export function announce(message: string) {
  window.dispatchEvent(new CustomEvent(EVENT, { detail: message }));
}

/** One polite live region for confirmations; each message stays for six seconds. */
export function Toaster() {
  const [message, setMessage] = useState("");
  const [key, setKey] = useState(0);
  useEffect(() => {
    const show = (e: Event) => {
      setMessage((e as CustomEvent<string>).detail);
      setKey((k) => k + 1);
    };
    window.addEventListener(EVENT, show);
    return () => window.removeEventListener(EVENT, show);
  }, []);
  useEffect(() => {
    if (!message) return;
    const timer = setTimeout(() => setMessage(""), 6000);
    return () => clearTimeout(timer);
  }, [message, key]);
  return (
    <div
      role="status"
      aria-live="polite"
      className="pointer-events-none fixed inset-x-0 bottom-4 z-50 flex justify-center px-4"
    >
      {message && (
        <p
          key={key}
          className="pointer-events-auto max-w-lg rounded-[12px] bg-crm-navy px-4 py-3 text-sm font-semibold text-white shadow-lg"
        >
          {message}
        </p>
      )}
    </div>
  );
}
