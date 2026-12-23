import type { Metadata } from "next";
import { Suspense } from "react";
import { AdminNav } from "@/components/admin/admin-nav";
import { Container } from "@/components/ui/container";

export const metadata: Metadata = {
  title: { default: "Admin", template: "%s | Exinovia admin" },
  robots: { index: false, follow: false },
};

export default function AdminLayout({ children }: LayoutProps<"/admin">) {
  return (
    <div className="min-h-[60vh] bg-surface">
      <Suspense fallback={<div className="h-12 border-b border-line bg-canvas" />}>
        <AdminNav />
      </Suspense>
      <Container className="py-10">{children}</Container>
    </div>
  );
}
