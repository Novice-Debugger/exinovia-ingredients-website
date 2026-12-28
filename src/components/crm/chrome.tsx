"use client";

import {
  Bell,
  Building2,
  Download,
  FileText,
  FlaskConical,
  Globe,
  Mail,
  LayoutGrid,
  LogOut,
  Menu,
  MessageSquare,
  Plus,
  Search,
  Send,
  Settings,
  Users,
  X,
  ChartColumn,
} from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { logout } from "@/app/admin/actions";
import { Toaster } from "./toast";
import { cn } from "@/lib/utils";

export interface ChromeUser {
  name: string;
  initials: string;
  roleLabel: string;
}

export interface ChromeMailbox {
  email: string;
  syncedLabel: string;
  error: boolean;
}

const items = [
  { href: "/admin", label: "Dashboard", icon: LayoutGrid, exact: true },
  { href: "/admin/enquiries", label: "Enquiries", icon: MessageSquare, badge: "new" as const },
  { href: "/admin/customers", label: "Customers", icon: Building2 },
  { href: "/admin/suppliers", label: "Suppliers", icon: Users },
  { href: "/admin/ingredients", label: "Ingredients", icon: FlaskConical },
  { href: "/admin/catalogue", label: "Website catalogue", icon: Globe },
  { href: "/admin/email", label: "Email", icon: Mail, badge: "potential" as const },
  { href: "/admin/capture", label: "Capture from email", icon: Download },
  { href: "/admin/quotations", label: "Quotations", icon: FileText },
  { href: "/admin/rfqs", label: "Price requests", icon: Send },
  { href: "/admin/reports", label: "Reports", icon: ChartColumn },
];

const isActive = (pathname: string, href: string, exact?: boolean) =>
  exact ? pathname === href : pathname === href || pathname.startsWith(`${href}/`);

function Brand({ compact }: { compact?: boolean }) {
  return (
    <Link
      href="/admin"
      className="flex items-center gap-2.5 px-2 pt-1 pb-2.5 text-white hover:no-underline"
    >
      <span className="flex size-[34px] shrink-0 items-center justify-center rounded-[9px] bg-accent font-display text-[15px] font-extrabold text-[#072a36]">
        E
      </span>
      <span className={cn("flex flex-col", compact && "max-crm:hidden")}>
        <b className="font-display text-[15px] font-extrabold tracking-[0.04em]">EXINOVIA</b>
        <span className="text-[10.5px] font-semibold tracking-[0.16em] text-crm-nav-sub">CRM</span>
      </span>
    </Link>
  );
}

function NavLinks({
  newCount,
  potentialCount,
  onNavigate,
  rail,
}: {
  newCount: number;
  potentialCount: number;
  onNavigate?: () => void;
  rail?: boolean;
}) {
  const pathname = usePathname();
  return (
    <nav aria-label="CRM" className="flex flex-col gap-0.5">
      {items.map(({ href, label, icon: Icon, exact, badge }) => {
        const active = isActive(pathname, href, exact);
        return (
          <Link
            key={href}
            href={href}
            onClick={onNavigate}
            aria-current={active ? "page" : undefined}
            title={rail ? label : undefined}
            className={cn(
              "flex h-10 items-center gap-2.5 rounded-[9px] px-2.5 text-sm hover:bg-white/10 hover:no-underline",
              active ? "bg-primary font-semibold text-white" : "font-medium text-crm-nav",
              rail && "max-crm:w-[52px] max-crm:justify-center max-crm:px-0",
            )}
          >
            <Icon aria-hidden="true" className="size-[17px] shrink-0" strokeWidth={1.8} />
            <span className={cn("flex-1", rail && "max-crm:sr-only")}>{label}</span>
            {badge === "new" && newCount > 0 && (
              <span
                className={cn(
                  "rounded-full bg-accent px-2 py-px text-[11px] font-bold text-[#072a36]",
                  rail && "max-crm:hidden",
                )}
              >
                {newCount} new
              </span>
            )}
            {badge === "potential" && potentialCount > 0 && (
              <span
                title={`${potentialCount} potential enquiries to sort`}
                className={cn(
                  "min-w-6 rounded-full bg-white/15 px-2 py-px text-center text-[11px] font-bold text-white",
                  rail && "max-crm:hidden",
                )}
              >
                {potentialCount}
              </span>
            )}
          </Link>
        );
      })}
    </nav>
  );
}

function SettingsLink({ onNavigate, rail }: { onNavigate?: () => void; rail?: boolean }) {
  const pathname = usePathname();
  const active = isActive(pathname, "/admin/settings");
  return (
    <Link
      href="/admin/settings"
      onClick={onNavigate}
      aria-current={active ? "page" : undefined}
      title={rail ? "Settings" : undefined}
      className={cn(
        "flex h-10 items-center gap-2.5 rounded-[9px] px-2.5 text-sm hover:bg-white/10 hover:no-underline",
        active ? "bg-primary font-semibold text-white" : "font-medium text-crm-nav",
        rail && "max-crm:w-[52px] max-crm:justify-center max-crm:px-0",
      )}
    >
      <Settings aria-hidden="true" className="size-[17px]" strokeWidth={1.8} />
      <span className={cn(rail && "max-crm:sr-only")}>Settings</span>
    </Link>
  );
}

function MailboxCard({
  mailbox,
  onNavigate,
}: {
  mailbox?: ChromeMailbox;
  onNavigate?: () => void;
}) {
  return (
    <Link
      href="/admin/settings#email-connection"
      onClick={onNavigate}
      className="mb-2 block rounded-[12px] bg-white/[0.07] p-3 text-xs text-crm-nav hover:bg-white/10 hover:no-underline"
    >
      <span className="flex items-center gap-2 font-bold text-white">
        <span
          aria-hidden="true"
          className={cn(
            "size-2 rounded-full",
            !mailbox ? "bg-crm-nav-sub" : mailbox.error ? "bg-crm-amber-edge" : "bg-crm-green-edge",
          )}
        />
        {!mailbox
          ? "Mailbox not connected"
          : mailbox.error
            ? "Mailbox needs attention"
            : "Gmail connected"}
      </span>
      <span className="mt-1 block break-all">
        {mailbox ? `${mailbox.email} · ${mailbox.syncedLabel}` : "Connect contact@ in Settings"}
      </span>
    </Link>
  );
}

function AccountMenu({ user }: { user: ChromeUser }) {
  const ref = useRef<HTMLDetailsElement>(null);
  useEffect(() => {
    const close = (event: MouseEvent) => {
      if (ref.current?.open && !ref.current.contains(event.target as Node))
        ref.current.open = false;
    };
    document.addEventListener("click", close);
    return () => document.removeEventListener("click", close);
  }, []);
  return (
    <details ref={ref} className="relative">
      <summary
        aria-label={`Account: ${user.name}`}
        className="flex size-[42px] cursor-pointer list-none items-center justify-center rounded-full bg-[#e1ecf8] text-sm font-bold text-primary [&::-webkit-details-marker]:hidden"
      >
        {user.initials}
      </summary>
      <div className="absolute right-0 z-30 mt-2 w-60 rounded-[12px] border border-crm-line bg-canvas p-2 shadow-menu">
        <p className="px-3 pt-2 pb-1 text-sm font-semibold text-ink">{user.name}</p>
        <p className="px-3 pb-2 text-xs text-crm-muted">{user.roleLabel}</p>
        <Link
          href="/admin/account"
          className="block rounded-[8px] px-3 py-2 text-sm text-ink hover:bg-crm-hover hover:no-underline"
        >
          My account
        </Link>
        <form action={logout}>
          <button className="flex w-full items-center gap-2 rounded-[8px] px-3 py-2 text-left text-sm font-semibold text-primary hover:bg-crm-hover">
            <LogOut aria-hidden="true" className="size-4" /> Sign out
          </button>
        </form>
      </div>
    </details>
  );
}

const titles: [string, string][] = [
  ["/admin/enquiries/new", "New enquiry"],
  ["/admin/enquiries/potential", "Potential enquiries"],
  ["/admin/enquiries/", "Enquiry"],
  ["/admin/enquiries", "Enquiries"],
  ["/admin/suppliers", "Suppliers"],
  ["/admin/ingredients", "Ingredients"],
  ["/admin/catalogue", "Website catalogue"],
  ["/admin/rfqs", "Price requests"],
  ["/admin/settings", "Settings"],
  ["/admin/users", "Team"],
  ["/admin/account", "My account"],
  ["/admin/search", "Search"],
  ["/admin/customers", "Customers"],
  ["/admin/email", "Email"],
  ["/admin/capture", "Capture from email"],
  ["/admin/quotations", "Quotations"],
];

/** The CRM frame: sidebar (icon rail on tablets), top bar, and a slide-out menu on phones. */
export function CrmChrome({
  user,
  newCount,
  potentialCount,
  followUpsDue,
  mailbox,
  children,
}: {
  user: ChromeUser;
  newCount: number;
  potentialCount: number;
  followUpsDue: number;
  mailbox?: ChromeMailbox;
  children: ReactNode;
}) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const title =
    pathname === "/admin"
      ? "Dashboard"
      : (titles.find(([p]) => pathname.startsWith(p))?.[1] ?? "CRM");
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open]);

  return (
    <div className="flex min-h-dvh bg-crm-page font-sans text-ink">
      <a
        href="#crm-main"
        className="sr-only z-50 rounded-full bg-primary px-4 py-2 text-sm font-semibold text-white focus:not-sr-only focus:fixed focus:top-3 focus:left-3"
      >
        Skip to content
      </a>

      <aside className="sticky top-0 flex h-dvh w-[76px] shrink-0 flex-col items-center gap-[18px] overflow-y-auto bg-crm-navy px-2.5 py-4 text-white max-sm:hidden crm:w-[232px] crm:items-stretch crm:px-3.5 crm:py-5">
        <Brand compact />
        <NavLinks newCount={newCount} potentialCount={potentialCount} rail />
        <div className="mt-auto">
          <div className="max-crm:hidden">
            <MailboxCard mailbox={mailbox} />
          </div>
          <SettingsLink rail />
        </div>
      </aside>

      {open && (
        <div
          className="fixed inset-0 z-40 sm:hidden"
          role="dialog"
          aria-modal="true"
          aria-label="Menu"
        >
          <button
            type="button"
            aria-label="Close menu"
            className="absolute inset-0 bg-crm-navy/50"
            onClick={() => setOpen(false)}
          />
          <div className="relative flex h-full w-[260px] flex-col gap-[18px] bg-crm-navy px-3.5 py-5 text-white">
            <div className="flex items-start justify-between">
              <Brand />
              <button
                type="button"
                onClick={() => setOpen(false)}
                aria-label="Close menu"
                className="flex size-11 items-center justify-center rounded-[10px] bg-white/10"
              >
                <X aria-hidden="true" className="size-5" />
              </button>
            </div>
            <NavLinks
              newCount={newCount}
              potentialCount={potentialCount}
              onNavigate={() => setOpen(false)}
            />
            <div className="mt-auto">
              <MailboxCard mailbox={mailbox} onNavigate={() => setOpen(false)} />
              <SettingsLink onNavigate={() => setOpen(false)} />
            </div>
          </div>
        </div>
      )}

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-20 flex items-center gap-2.5 bg-crm-navy px-3 py-2.5 text-white sm:hidden">
          <button
            type="button"
            onClick={() => setOpen(true)}
            aria-label="Open menu"
            className="flex size-11 items-center justify-center rounded-[10px] bg-white/10"
          >
            <Menu aria-hidden="true" className="size-5" />
          </button>
          <b className="flex-1 truncate font-display text-base font-bold">{title}</b>
          <Link
            href="/admin/search"
            aria-label="Search"
            className="flex size-11 items-center justify-center rounded-[10px] bg-white/10 text-white"
          >
            <Search aria-hidden="true" className="size-5" />
          </Link>
          <Link
            href="/admin/enquiries/new"
            aria-label="New enquiry"
            className="flex size-11 items-center justify-center rounded-[10px] bg-accent text-[#072a36]"
          >
            <Plus aria-hidden="true" className="size-5" strokeWidth={2.2} />
          </Link>
        </header>

        <header className="flex flex-wrap items-center gap-3 border-b border-crm-line bg-canvas px-5 py-3 max-sm:hidden crm:px-7 crm:py-3.5">
          <form
            action="/admin/search"
            role="search"
            className="flex h-[42px] min-w-[160px] flex-[1_1_180px] items-center gap-2.5 rounded-[10px] border border-crm-line bg-crm-page px-3.5"
          >
            <Search aria-hidden="true" className="size-4 shrink-0 text-crm-muted" />
            <label htmlFor="crm-search" className="sr-only">
              Search
            </label>
            <input
              id="crm-search"
              name="q"
              type="search"
              placeholder="Search enquiries, suppliers, ingredients, CAS or email…"
              className="min-w-0 flex-1 border-0 bg-transparent text-sm text-ink outline-none placeholder:text-crm-muted"
            />
          </form>
          <Link
            href="/admin/capture"
            className="inline-flex h-[42px] items-center gap-1.5 rounded-[10px] border border-crm-line bg-canvas px-4 text-sm font-semibold text-ink hover:bg-crm-hover hover:no-underline"
          >
            <Download aria-hidden="true" className="size-4" /> Capture email
          </Link>
          <Link
            href="/admin/enquiries/new"
            className="inline-flex h-[42px] items-center gap-1.5 rounded-[10px] bg-primary px-4 text-sm font-bold text-white hover:bg-crm-navy hover:no-underline"
          >
            <Plus aria-hidden="true" className="size-4" strokeWidth={2.4} /> New enquiry
          </Link>
          <Link
            href="/admin?card=overdue"
            aria-label={followUpsDue ? `Follow-ups due: ${followUpsDue}` : "Follow-ups: none due"}
            className="relative flex size-[42px] items-center justify-center rounded-[10px] border border-crm-line bg-canvas text-crm-body"
          >
            <Bell aria-hidden="true" className="size-[18px]" />
            {followUpsDue > 0 && (
              <span className="absolute -top-1.5 -right-1.5 min-w-5 rounded-full bg-crm-red px-1.5 text-center text-[11px] leading-5 font-bold text-white">
                {followUpsDue}
              </span>
            )}
          </Link>
          <AccountMenu user={user} />
        </header>

        <main id="crm-main" className="flex flex-col gap-5 p-4 sm:p-5 crm:px-7 crm:pt-6 crm:pb-8">
          {children}
        </main>
        <Toaster />
      </div>
    </div>
  );
}
