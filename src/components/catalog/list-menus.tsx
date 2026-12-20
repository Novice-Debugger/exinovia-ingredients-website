import type { KeyboardEvent, MouseEvent } from "react";
import { Icon } from "@/components/ui/icon";
import { LETTERS, type ListingSort } from "@/lib/catalog/listing";
import { cn } from "@/lib/utils";

/** The filter card's plain menus: A–Z (phones and tablets) and Sort. */

type FollowLink = (event: MouseEvent<HTMLAnchorElement>) => void;

interface MenuProps {
  open: boolean;
  onToggle: () => void;
  onClose: () => void;
  onFollow: FollowLink;
}

/** Escape closes the menu and returns to its button, the first one inside. */
const closeOnEscape = (onClose: () => void) => (event: KeyboardEvent<HTMLDivElement>) => {
  if (event.key !== "Escape") return;
  onClose();
  event.currentTarget.querySelector("button")?.focus();
};

const Chevron = ({ open }: { open: boolean }) => (
  <Icon
    name="chevron-down"
    strokeWidth={2.4}
    className={cn("size-3 shrink-0 transition-transform", open && "rotate-180")}
  />
);

/** Larger screens show the letters in a row instead. */
export function LetterMenu({
  open,
  onToggle,
  onClose,
  onFollow,
  current,
  available,
  hrefFor,
}: MenuProps & {
  current: string;
  available: Set<string>;
  hrefFor: (letter: string) => string;
}) {
  return (
    <div className="contents md:hidden" onKeyDown={closeOnEscape(onClose)}>
      <button
        type="button"
        aria-expanded={open}
        onClick={onToggle}
        className={cn(
          "order-3 flex h-11 items-center justify-between gap-1.5 rounded-xl border px-3 text-[13px] font-semibold text-ink-subtle transition-colors",
          open || current ? "border-accent" : "border-divider",
          open && "bg-frost",
        )}
      >
        <span>
          A–Z: <span className="text-primary">{current || "All"}</span>
        </span>
        <Chevron open={open} />
      </button>
      {open && (
        <ul className="order-last col-span-full mt-0.5 grid grid-cols-[repeat(auto-fill,minmax(44px,1fr))] gap-1 rounded-[14px] border border-line p-2.5 shadow-float">
          {["", ...LETTERS].map((letter) => (
            <li key={letter}>
              <LetterLink
                large
                letter={letter}
                current={letter === current}
                available={!letter || available.has(letter)}
                href={hrefFor(letter)}
                onFollow={(event) => {
                  onFollow(event);
                  onClose();
                }}
              />
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

export function SortMenu({
  open,
  onToggle,
  onClose,
  onFollow,
  value,
  options,
  current,
  hrefFor,
}: MenuProps & {
  value: string;
  options: { id: ListingSort; label: string }[];
  current: string;
  hrefFor: (id: ListingSort) => string;
}) {
  return (
    <div
      className="contents lg:relative lg:order-3 lg:ml-auto lg:block"
      onKeyDown={closeOnEscape(onClose)}
    >
      <button
        type="button"
        aria-expanded={open}
        onClick={onToggle}
        className="order-2 -my-1 flex h-11 items-center gap-1.5 justify-self-end px-1 text-[13px] font-semibold whitespace-nowrap text-ink-subtle transition-colors md:col-span-2 lg:my-0 lg:h-[42px] lg:gap-2 lg:rounded-[10px] lg:border lg:border-divider lg:px-3.5 lg:text-sm lg:hover:border-accent"
      >
        <span>
          Sort: <span className="text-primary">{value}</span>
        </span>
        <Chevron open={open} />
      </button>
      {open && (
        <ul className="order-last col-span-full mt-0.5 rounded-[14px] border border-line bg-canvas p-1.5 shadow-float lg:absolute lg:top-[50px] lg:right-0 lg:z-30 lg:mt-0 lg:w-[200px] lg:rounded-2xl lg:p-2">
          {options.map((option) => (
            <li key={option.id}>
              <a
                href={hrefFor(option.id)}
                onClick={(event) => {
                  onFollow(event);
                  onClose();
                }}
                aria-current={option.id === current ? "true" : undefined}
                className={cn(
                  "flex min-h-11 items-center rounded-[10px] px-3 text-[14.5px] text-ink transition-colors hover:bg-frost lg:min-h-10 lg:text-sm",
                  option.id === current ? "bg-ice font-bold" : "font-medium",
                )}
              >
                {option.label}
              </a>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

export function LetterLink({
  letter,
  current,
  available,
  href,
  onFollow,
  large = false,
}: {
  /** "" is the "All" link. */
  letter: string;
  current: boolean;
  available: boolean;
  href: string;
  onFollow: FollowLink;
  /** Finger-sized, for the phone menu. */
  large?: boolean;
}) {
  const shape = cn(
    "flex items-center justify-center rounded-lg text-[13px] font-bold",
    large ? "h-11" : "h-[30px] min-w-7",
    !large && !letter && "px-2.5",
  );
  if (!available) {
    return (
      <span className={cn(shape, "text-rail")}>
        {letter}
        <span className="sr-only"> (no ingredients)</span>
      </span>
    );
  }
  return (
    <a
      href={href}
      onClick={onFollow}
      aria-current={current ? "true" : undefined}
      className={cn(
        shape,
        "transition-colors",
        current ? "bg-primary text-white" : "text-primary hover:bg-accent-soft",
      )}
    >
      {letter || "All"}
    </a>
  );
}
