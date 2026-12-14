import type { FieldErrors } from "./fields";

/** JSON body returned by the enquiry API. Shared by the route handler and the browser. */
export type SubmissionResponse =
  { ok: true; reference?: string } | { ok: false; message: string; fieldErrors?: FieldErrors };
