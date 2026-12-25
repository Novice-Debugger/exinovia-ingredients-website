import type { Metadata } from "next";
import { connection } from "next/server";
import { Suspense } from "react";
import { addUser, resetUserPassword, updateTeamMember } from "@/app/admin/actions";
import { ActionForm, Field } from "@/components/admin/action-form";
import { getDb } from "@/lib/admin/db";
import { requireOwner } from "@/lib/admin/session";
import { listUsers, roles, type AdminUser } from "@/lib/admin/users";
import { cn } from "@/lib/utils";

export const metadata: Metadata = { title: "Team" };

const dateTime = new Intl.DateTimeFormat("en-GB", {
  dateStyle: "medium",
  timeStyle: "short",
  timeZone: "Asia/Kolkata",
});

export default function TeamPage() {
  return (
    <Suspense fallback={<div className="h-96 rounded-[14px] bg-canvas" />}>
      <Team />
    </Suspense>
  );
}

async function Team() {
  await connection();
  const owner = await requireOwner();
  const users = await listUsers(await getDb());
  return (
    <>
      <h1 className="font-display text-[22px] font-extrabold text-crm-navy sm:text-[26px]">Team</h1>
      <p className="mt-1 text-sm text-crm-muted">
        Everyone who can sign in to the admin. Owners also manage this list; team members work on
        enquiries and suppliers.
      </p>

      <ul className="mt-6 space-y-3">
        {users.map((user) => (
          <li
            key={user.id}
            className={cn(
              "rounded-[14px] border border-crm-line bg-canvas p-5",
              !user.active && "opacity-70",
            )}
          >
            <TeamMember user={user} self={user.id === owner.id} />
          </li>
        ))}
      </ul>

      <section
        aria-labelledby="add-title"
        className="mt-8 max-w-xl rounded-[14px] border border-crm-line bg-canvas p-6"
      >
        <h2 id="add-title" className="text-lg font-bold text-ink">
          Add a team member
        </h2>
        <p className="mt-1 text-sm text-crm-muted">
          They get a temporary password to share with them, and choose their own when they first
          sign in.
        </p>
        <ActionForm
          action={addUser}
          submitLabel="Create account"
          pendingLabel="Creating…"
          className="mt-4"
        >
          <Field label="Name" name="name" />
          <Field label="Email" name="email" type="email" />
          <label className="mt-3 block">
            <span className="text-sm font-medium text-ink">Role</span>
            <select
              name="role"
              defaultValue="member"
              className="mt-1 block h-10 w-full rounded-[10px] border border-crm-line bg-canvas px-3 text-[15px]"
            >
              {roles.map((role) => (
                <option key={role.id} value={role.id}>
                  {role.label}
                </option>
              ))}
            </select>
          </label>
        </ActionForm>
      </section>
    </>
  );
}

function TeamMember({ user, self }: { user: AdminUser; self: boolean }) {
  const role = roles.find((r) => r.id === user.role)?.label;
  return (
    <div className="flex flex-wrap items-start justify-between gap-4">
      <div>
        <p className="font-semibold text-ink">
          {user.name} {self && <span className="font-normal text-crm-muted">(you)</span>}
        </p>
        <p className="text-sm text-crm-muted">
          {user.email} · {role} · {user.active ? "Active" : "Switched off"}
        </p>
        <p className="mt-1 text-xs text-ink-subtle">
          {user.mustChangePassword
            ? "Has not chosen a password yet"
            : user.lastLoginAt
              ? `Last signed in ${dateTime.format(user.lastLoginAt)}`
              : "Never signed in"}
        </p>
      </div>
      {!self && (
        <div className="flex flex-wrap items-start gap-2">
          <ActionForm
            action={resetUserPassword}
            submitLabel="Reset password"
            tone="quiet"
            buttonClassName="mt-0"
          >
            <input type="hidden" name="id" value={user.id} />
          </ActionForm>
          <ActionForm
            action={updateTeamMember}
            submitLabel={user.role === "owner" ? "Make team member" : "Make owner"}
            tone="quiet"
            buttonClassName="mt-0"
          >
            <input type="hidden" name="id" value={user.id} />
            <input type="hidden" name="role" value={user.role === "owner" ? "member" : "owner"} />
          </ActionForm>
          <ActionForm
            action={updateTeamMember}
            submitLabel={user.active ? "Switch off" : "Switch on"}
            tone={user.active ? "danger" : "quiet"}
            buttonClassName="mt-0"
          >
            <input type="hidden" name="id" value={user.id} />
            <input type="hidden" name="active" value={user.active ? "false" : "true"} />
          </ActionForm>
        </div>
      )}
    </div>
  );
}
