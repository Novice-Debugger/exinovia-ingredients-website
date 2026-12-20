import { termsContent } from "@content/pages/terms";
import type { Metadata } from "next";
import { LegalPage } from "@/components/info/legal-page";
import { pageMetadata } from "@/lib/seo";

export const metadata: Metadata = pageMetadata({
  title: termsContent.crumb,
  description: termsContent.description,
  path: termsContent.path,
});

export default function TermsPage() {
  return <LegalPage doc={termsContent} />;
}
