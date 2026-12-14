"use client";

import { useState } from "react";
import type { FieldErrors } from "@/lib/forms/fields";
import type { SubmissionResponse } from "@/lib/forms/submission";

/**
 * idle → submitting → success (registered, with reference)
 *                   → error (known failure: validation, rate limit, server refused)
 *                   → uncertain (no usable response; resubmitting is safe because the
 *                     submission id makes registration idempotent)
 */
export type SubmissionStatus = "idle" | "submitting" | "success" | "error" | "uncertain";

export function useSubmission(endpoint: string) {
  const [status, setStatus] = useState<SubmissionStatus>("idle");
  const [message, setMessage] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [reference, setReference] = useState<string | undefined>();

  async function submit(body: unknown): Promise<SubmissionResponse | null> {
    setStatus("submitting");
    setMessage(null);
    let result: SubmissionResponse;
    try {
      const response = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      result = (await response.json()) as SubmissionResponse;
    } catch {
      setStatus("uncertain");
      return null;
    }

    if (result.ok) {
      setStatus("success");
      setFieldErrors({});
      setReference(result.reference);
    } else {
      setStatus("error");
      setMessage(result.message);
      setFieldErrors(result.fieldErrors ?? {});
    }
    return result;
  }

  function reset() {
    setStatus("idle");
    setMessage(null);
    setFieldErrors({});
    setReference(undefined);
  }

  return { status, message, fieldErrors, setFieldErrors, reference, submit, reset };
}
