import type { Metadata } from "next";
import { connection } from "next/server";
import { Suspense } from "react";
import { changePassword, updateProfile } from "@/app/admin/actions";
import { ActionForm, Field } from "@/components/admin/action-form";
import { MIN_PASSWORD_LENGTH } from "@/lib/admin/password";
import { requireUser } from "@/lib/admin/session";
import { roles } from "@/lib/admin/users";

export const metadata: Metadata = { title: "My account" };

export default function AccountPage() {
  return (
    <Suspense fallback={<div className="h-96 rounded-[14px] bg-canvas" />}>
      <Account />
    </Suspense>
  );
}

async function Account() {
  await connection();
  const user = await requireUser({ allowPasswordChange: true });
  const welcome = user.mustChangePassword;
  return (
    <div className="max-w-xl">
      <h1 className="font-display text-[22px] font-extrabold text-crm-navy sm:text-[26px]">
        {welcome ? `Welcome, ${user.name}` : "My account"}
      </h1>
      <p className="mt-1 text-sm text-crm-muted">
        {user.email} · {roles.find((r) => r.id === user.role)?.label}
      </p>
      {welcome && (
        <p className="mt-4 rounded-[10px] border border-accent/40 bg-accent-soft px-3 py-2 text-sm text-ink">
          Choose your own password to continue. Use the temporary password you were given as the
          current password.
        </p>
      )}

      <section
        aria-labelledby="password-title"
        className="mt-6 rounded-[14px] border border-crm-line bg-canvas p-6"
      >
        <h2 id="password-title" className="text-lg font-bold text-ink">
          {welcome ? "Choose your password" : "Change password"}
        </h2>
        <ActionForm action={changePassword} submitLabel="Save password" className="mt-3">
          <input
            type="hidden"
            name="username"
            autoComplete="username"
            value={user.email}
            readOnly
          />
          <Field
            label={welcome ? "Temporary password" : "Current password"}
            name="current"
            type="password"
            autoComplete="current-password"
          />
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
      </section>

      {!welcome && (
        <section
          aria-labelledby="name-title"
          className="mt-6 rounded-[14px] border border-crm-line bg-canvas p-6"
        >
          <h2 id="name-title" className="text-lg font-bold text-ink">
            Your name
          </h2>
          <p className="mt-1 text-sm text-crm-muted">Shown on the notes and changes you make.</p>
          <ActionForm action={updateProfile} submitLabel="Save name" className="mt-3">
            <Field label="Name" name="name" autoComplete="name" defaultValue={user.name} />
          </ActionForm>
        </section>
      )}
    </div>
  );
}
