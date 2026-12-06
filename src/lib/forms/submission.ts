import type { FieldErrors } from "./fields";

/** Outcome of a form submission service, independent of HTTP. */
export type SubmissionResult =
  { ok: true; reference?: string } | { ok: false; reason: "invalid"; fieldErrors: FieldErrors };

/** JSON body returned by the form API routes. Shared by the route handlers and the browser. */
export type SubmissionResponse =
  { ok: true; reference?: string } | { ok: false; message: string; fieldErrors?: FieldErrors };
