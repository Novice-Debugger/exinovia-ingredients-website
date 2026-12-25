import type { Metadata } from "next";
import { Suspense } from "react";
import { CrmFrame } from "@/components/crm/frame";

export const metadata: Metadata = {
  title: { default: "CRM", template: "%s | Exinovia CRM" },
  robots: { index: false, follow: false },
};

export default function AdminLayout({ children }: LayoutProps<"/admin">) {
  return (
    <Suspense fallback={<div className="min-h-dvh bg-crm-page" />}>
      <CrmFrame>{children}</CrmFrame>
    </Suspense>
  );
}
