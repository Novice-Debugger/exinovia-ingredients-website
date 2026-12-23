import { company } from "@content/company";
import { Icon } from "@/components/ui/icon";
import { cn } from "@/lib/utils";

/** Round social profile links (footer and mobile menu). */
export function SocialLinks({ size = "md" }: { size?: "sm" | "md" | "lg" }) {
  return (
    <ul className={cn("flex", size === "sm" ? "gap-2" : "gap-2.5")}>
      {company.social.map((profile) => (
        <li key={profile.href}>
          <a
            href={profile.href}
            target="_blank"
            rel="noopener noreferrer"
            aria-label={`${company.name} on ${profile.label}`}
            className={cn(
              "flex items-center justify-center rounded-full border border-divider bg-canvas text-primary transition-colors hover:border-accent hover:bg-accent-soft/60",
              size === "sm" && "size-[38px]",
              size === "md" && "size-10",
              size === "lg" && "size-11",
            )}
          >
            <Icon name={profile.icon} className={size === "sm" ? "size-4" : "size-[18px]"} />
          </a>
        </li>
      ))}
    </ul>
  );
}
