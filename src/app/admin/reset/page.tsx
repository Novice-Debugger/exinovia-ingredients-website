import type { Metadata } from "next";
import Link from "next/link";
import { connection } from "next/server";
import { Suspense } from "react";
import { resetPassword } from "@/app/admin/actions";
import { ActionForm, Field } from "@/components/admin/action-form";
import { getDb } from "@/lib/admin/db";
import { MIN_PASSWORD_LENGTH } from "@/lib/admin/password";
import { findPasswordReset } from "@/lib/admin/users";

export const metadata: Metadata = { title: "Choose a new password" };

export default function ResetPasswordPage({ searchParams }: PageProps<"/admin/reset">) {
  return (
    <div className="mx-auto max-w-sm">
      <h1 className="text-2xl font-bold text-ink">Choose a new password</h1>
      <Suspense fallback={<div className="mt-6 h-72 rounded-card bg-canvas" />}>
        <ResetForm searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

async function ResetForm({
  searchParams,
}: {
  searchParams: PageProps<"/admin/reset">["searchParams"];
}) {
  await connection();
  const raw = (await searchParams).token;
  const token = typeof raw === "string" ? raw : "";
  const user = token ? await findPasswordReset(await getDb(), token) : undefined;
  if (!user) {
    return (
      <div className="mt-6 rounded-card border border-line bg-canvas p-6 text-sm text-ink">
        <p>This reset link has expired or was already used.</p>
        <p className="mt-3">
          <Link href="/admin/forgot" className="font-semibold text-primary hover:underline">
            Ask for a new link
          </Link>
        </p>
      </div>
    );
  }
  return (
    <ActionForm
      action={resetPassword}
      submitLabel="Save new password"
      className="mt-6 rounded-card border border-line bg-canvas p-6"
      buttonClassName="w-full"
    >
      <p className="mb-3 text-sm text-ink-muted">For {user.email}</p>
      <input type="hidden" name="token" value={token} />
      <input type="hidden" name="username" autoComplete="username" value={user.email} readOnly />
      <Field
        label="New password"
        name="password"
        type="password"
        autoComplete="new-password"
        hint={`At least ${MIN_PASSWORD_LENGTH} characters.`}
      />
      <Field
        label="Repeat the new password"
        name="confirm"
        type="password"
        autoComplete="new-password"
      />
    </ActionForm>
  );
}
