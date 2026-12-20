import { privacyContent } from "@content/pages/privacy";
import type { Metadata } from "next";
import { LegalPage } from "@/components/info/legal-page";
import { pageMetadata } from "@/lib/seo";

export const metadata: Metadata = pageMetadata({
  title: privacyContent.crumb,
  description: privacyContent.description,
  path: privacyContent.path,
});

export default function PrivacyPage() {
  return <LegalPage doc={privacyContent} />;
}
