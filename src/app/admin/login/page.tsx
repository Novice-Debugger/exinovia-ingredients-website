import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";
import { login } from "@/app/admin/actions";
import { ActionForm, Field } from "@/components/admin/action-form";
import { getDb } from "@/lib/admin/db";
import { currentUser } from "@/lib/admin/session";
import { countUsers } from "@/lib/admin/users";

export const metadata: Metadata = { title: "Sign in" };

export default function LoginPage({ searchParams }: PageProps<"/admin/login">) {
  return (
    <div className="mx-auto max-w-sm">
      <h1 className="text-2xl font-bold text-ink">Sign in</h1>
      <p className="mt-1 text-sm text-ink-muted">Exinovia team admin.</p>
      <Suspense fallback={<div className="mt-6 h-64 rounded-card bg-canvas" />}>
        <LoginForm searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

async function LoginForm({
  searchParams,
}: {
  searchParams: PageProps<"/admin/login">["searchParams"];
}) {
  await connection();
  if ((await countUsers(await getDb())) === 0) redirect("/admin/setup");
  if (await currentUser()) redirect("/admin/enquiries");
  const params = await searchParams;
  const next = params.next;
  return (
    <>
      {params.reset === "1" && (
        <p
          role="status"
          className="mt-6 rounded-control border border-accent/40 bg-accent-soft px-3 py-2 text-sm text-ink"
        >
          Your password has been changed. Sign in with the new one.
        </p>
      )}
      <ActionForm
        action={login}
        submitLabel="Sign in"
        pendingLabel="Signing in…"
        className="mt-6 rounded-card border border-line bg-canvas p-6"
        buttonClassName="w-full"
      >
        <input type="hidden" name="next" value={typeof next === "string" ? next : ""} />
        <Field label="Email" name="email" type="email" autoComplete="username" />
        <Field label="Password" name="password" type="password" autoComplete="current-password" />
        <p className="mt-2 text-right text-sm">
          <Link href="/admin/forgot" className="font-semibold text-primary hover:underline">
            Forgot password?
          </Link>
        </p>
      </ActionForm>
    </>
  );
}
