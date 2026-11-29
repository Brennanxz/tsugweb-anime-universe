import { Link } from "@tanstack/react-router";
import { VERIFY_URL } from "@/lib/assets";
import type { Author } from "@/lib/social";
import { cn } from "@/lib/utils";
import { BADGE_LABELS } from "@/lib/badges";

export function VerifiedBadge({ badge, className }: { badge?: string | null; className?: string }) {
  return (
    <img
      src={VERIFY_URL}
      alt={badge === "staff" ? "TsuG verify · Staff" : "TsuG verify"}
      title={`TsuG verify${badge ? ` · ${BADGE_LABELS[badge] ?? badge}` : ""}`}
      className={cn("inline-block size-4 shrink-0", className)}
      width={16}
      height={16}
    />
  );
}

export function Avatar({ src, name, className }: { src: string | null | undefined; name: string; className?: string }) {
  return src ? (
    <img src={src} alt={name} className={cn("size-10 shrink-0 rounded-full object-cover ring-1 ring-border", className)} loading="lazy" />
  ) : (
    <div className={cn("grid size-10 shrink-0 place-items-center rounded-full bg-neon font-bold text-primary-foreground", className)}>
      {name.slice(0, 1).toUpperCase()}
    </div>
  );
}

export function AuthorLine({ author, extra }: { author: Author; extra?: string }) {
  return (
    <div className="flex min-w-0 items-center gap-1 text-sm">
      <Link to="/u/$handle" params={{ handle: author.handle }} className="truncate font-semibold hover:underline">
        {author.display_name || author.handle}
      </Link>
      {author.tsug_verified && <VerifiedBadge badge={author.verification_badge} />}
      {author.tsug_verified && author.verification_badge && (
        <span className="rounded bg-accent/20 px-1 text-[10px] font-semibold uppercase text-accent">{BADGE_LABELS[author.verification_badge] ?? author.verification_badge}</span>
      )}
      <span className="truncate text-muted-foreground">@{author.handle}{extra ? ` · ${extra}` : ""}</span>
    </div>
  );
}

export function timeAgo(iso: string) {
  const s = (Date.now() - new Date(iso).getTime()) / 1000;
  if (s < 60) return "ahora";
  if (s < 3600) return `${Math.floor(s / 60)} min`;
  if (s < 86400) return `${Math.floor(s / 3600)} h`;
  return new Date(iso).toLocaleDateString("es", { day: "numeric", month: "short" });
}
