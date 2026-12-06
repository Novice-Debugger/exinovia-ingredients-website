import { company } from "@content/company";
import { telLink } from "@/lib/utils";

/** Shown with server errors so a lead is never lost. */
export function FallbackContact() {
  return (
    <>
      {" "}
      You can also email{" "}
      <a className="font-semibold underline" href={`mailto:${company.contact.email}`}>
        {company.contact.email}
      </a>{" "}
      or call{" "}
      <a className="font-semibold underline" href={telLink(company.contact.phone)}>
        {company.contact.phone}
      </a>
      .
    </>
  );
}
