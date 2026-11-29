import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { zodValidator, fallback } from "@tanstack/zod-adapter";
import { z } from "zod";
import { AppShell, MobileBrandBar } from "@/components/tsug/AppShell";
import { Composer } from "@/components/tsug/Composer";
import { PostCard } from "@/components/tsug/PostCard";
import { ClipsFeed } from "@/components/tsug/ClipsFeed";
import { useAuth } from "@/hooks/use-auth";
import { feedQuery, type FeedKind } from "@/lib/social";
import { cn } from "@/lib/utils";

const search = z.object({
  tab: fallback(z.string(), "para-ti").default("para-ti"),
  cat: fallback(z.string(), "todo").default("todo"),
});

export const Route = createFileRoute("/")({
  validateSearch: zodValidator(search),
  head: () => ({
    meta: [
      { title: "TsuGWeb — Tu universo anime" },
      { name: "description", content: "Feed otaku: anime, manga, fanarts, cosplay, VTubers y clips en TsuGWeb." },
      { property: "og:title", content: "TsuGWeb — Tu universo anime" },
      { property: "og:description", content: "Feed otaku: anime, manga, fanarts, cosplay, VTubers y clips." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Index,
});

const TABS: { id: FeedKind; label: string }[] = [
  { id: "para-ti", label: "Para ti" },
  { id: "siguiendo", label: "Siguiendo" },
  { id: "clips", label: "Clips" },
];
const CHIPS = [
  { id: "todo", label: "Todo" },
  { id: "anime", label: "Anime" },
  { id: "manga", label: "Manga" },
  { id: "fanarts", label: "FanArts" },
  { id: "cosplay", label: "Cosplay" },
  { id: "vtubers", label: "VTubers" },
];

function Index() {
  const { tab, cat } = Route.useSearch();
  const kind: FeedKind = tab === "siguiendo" || tab === "clips" ? tab : "para-ti";
  const { user, following } = useAuth();
  const feed = useQuery(feedQuery(kind, cat, kind === "siguiendo" ? following : null));

  return (
    <AppShell>
      <div className="sticky top-0 z-30 border-b border-border bg-background/85 backdrop-blur">
        <MobileBrandBar />
        <div className="grid grid-cols-3">
          {TABS.map((t) => (
            <Link key={t.id} to="/" search={{ tab: t.id, cat }} className="relative py-4 text-center text-[15px] font-semibold text-muted-foreground hover:bg-card">
              <span className={cn(kind === t.id && "text-foreground")}>{t.label}</span>
              {kind === t.id && <span className="absolute bottom-0 left-1/2 h-1 w-14 -translate-x-1/2 rounded-full bg-neon" />}
            </Link>
          ))}
        </div>
        <div className="no-scrollbar flex gap-2 overflow-x-auto px-4 py-2.5">
          {CHIPS.map((c) => (
            <Link
              key={c.id}
              to="/"
              search={{ tab: kind, cat: c.id }}
              className={cn(
                "shrink-0 rounded-full border px-4 py-1.5 text-sm",
                cat === c.id ? "border-transparent bg-neon font-semibold text-primary-foreground" : "border-border text-muted-foreground hover:text-foreground",
              )}
            >
              {c.label}
            </Link>
          ))}
        </div>
      </div>

      {kind !== "clips" && <Composer />}

      {feed.isPending ? (
        <div className="space-y-4 p-4">{[0, 1, 2].map((i) => <div key={i} className="h-40 animate-pulse rounded-2xl bg-card" />)}</div>
      ) : feed.isError ? (
        <p className="p-6 text-center text-muted-foreground">No se pudo cargar el feed. Recarga la página.</p>
      ) : kind === "clips" ? (
        <ClipsFeed posts={feed.data} />
      ) : feed.data.length === 0 ? (
        <div className="px-6 py-16 text-center text-muted-foreground">
          {kind === "siguiendo" && !user ? (
            <p><Link to="/auth" className="text-primary">Inicia sesión</Link> para ver a quién sigues.</p>
          ) : kind === "siguiendo" ? (
            <p>Sigue a otros otakus para ver sus publicaciones aquí.</p>
          ) : (
            <p>Todavía no hay publicaciones en esta categoría.</p>
          )}
        </div>
      ) : (
        feed.data.map((p) => <PostCard key={p.id} post={p} />)
      )}
    </AppShell>
  );
}
