import { LogOut } from "lucide-react";
import Link from "next/link";
import { connection } from "next/server";
import { logout } from "@/app/admin/actions";
import { Container } from "@/components/ui/container";
import { currentUser } from "@/lib/admin/session";
import { roles } from "@/lib/admin/users";

/** The admin's own menu, shown once someone is signed in. */
export async function AdminNav() {
  await connection();
  const user = await currentUser();
  if (!user || user.mustChangePassword) return null;
  const links = [
    { href: "/admin/enquiries", label: "Enquiries" },
    { href: "/admin/suppliers", label: "Suppliers" },
    { href: "/admin/rfqs", label: "Quotations" },
    ...(user.role === "owner" ? [{ href: "/admin/users", label: "Team" }] : []),
    { href: "/admin/account", label: "My account" },
  ];
  return (
    <nav aria-label="Admin" className="border-b border-line bg-canvas">
      <Container className="flex h-12 items-center gap-5 text-sm">
        <span className="font-display font-bold text-primary">Admin</span>
        {links.map((link) => (
          <Link
            key={link.href}
            href={link.href}
            className="font-medium text-ink hover:text-primary"
          >
            {link.label}
          </Link>
        ))}
        <span className="ml-auto text-ink-muted max-sm:hidden">
          {user.name} · {roles.find((r) => r.id === user.role)?.label}
        </span>
        <form action={logout}>
          <button className="inline-flex items-center gap-1.5 font-semibold text-primary hover:underline">
            <LogOut className="size-4" aria-hidden="true" /> Sign out
          </button>
        </form>
      </Container>
    </nav>
  );
}
