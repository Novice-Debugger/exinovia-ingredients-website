import type { Metadata } from "next";
import Link from "next/link";
import { requestPasswordReset } from "@/app/admin/actions";
import { ActionForm, Field } from "@/components/admin/action-form";

export const metadata: Metadata = { title: "Forgot password" };

export default function ForgotPasswordPage() {
  return (
    <div className="mx-auto max-w-sm">
      <h1 className="text-2xl font-bold text-ink">Forgot your password?</h1>
      <p className="mt-1 text-sm text-ink-muted">
        Enter your admin email and we will send you a link to choose a new password.
      </p>
      <ActionForm
        action={requestPasswordReset}
        submitLabel="Send reset link"
        pendingLabel="Sending…"
        className="mt-6 rounded-card border border-line bg-canvas p-6"
        buttonClassName="w-full"
      >
        <Field label="Email" name="email" type="email" autoComplete="username" />
      </ActionForm>
      <p className="mt-4 text-center text-sm">
        <Link href="/admin/login" className="font-semibold text-primary hover:underline">
          Back to sign in
        </Link>
      </p>
    </div>
  );
}
