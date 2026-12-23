import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";
import { setupOwner } from "@/app/admin/actions";
import { ActionForm, Field } from "@/components/admin/action-form";
import { getDb } from "@/lib/admin/db";
import { countUsers } from "@/lib/admin/users";
import { MIN_PASSWORD_LENGTH } from "@/lib/admin/password";

export const metadata: Metadata = { title: "Set up the admin" };

/** First run only: the owner creates their own account. Afterwards this page sends people to sign in. */
export default function SetupPage() {
  return (
    <div className="mx-auto max-w-md">
      <h1 className="text-2xl font-bold text-ink">Create the owner account</h1>
      <p className="mt-1 text-sm text-ink-muted">
        This is done once. You will then add your team from the Team page.
      </p>
      <Suspense fallback={<div className="mt-6 h-96 rounded-card bg-canvas" />}>
        <SetupForm />
      </Suspense>
    </div>
  );
}

async function SetupForm() {
  await connection();
  if ((await countUsers(await getDb())) > 0) redirect("/admin/login");
  return (
    <ActionForm
      action={setupOwner}
      submitLabel="Create owner account"
      pendingLabel="Creating…"
      className="mt-6 rounded-card border border-line bg-canvas p-6"
      buttonClassName="w-full"
    >
      <Field
        label="Setup code"
        name="code"
        type="password"
        autoComplete="off"
        hint="The ADMIN_PASSWORD set in Vercel (the password the inbox used until now)."
      />
      <Field label="Your name" name="name" autoComplete="name" />
      <Field label="Your email" name="email" type="email" autoComplete="username" />
      <Field
        label="Choose a password"
        name="password"
        type="password"
        autoComplete="new-password"
        hint={`At least ${MIN_PASSWORD_LENGTH} characters.`}
      />
      <Field
        label="Repeat the password"
        name="confirm"
        type="password"
        autoComplete="new-password"
      />
    </ActionForm>
  );
}
