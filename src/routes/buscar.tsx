import { useState } from "react";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { zodValidator, fallback } from "@tanstack/zod-adapter";
import { z } from "zod";
import { Search } from "lucide-react";
import { AppShell } from "@/components/tsug/AppShell";
import { Avatar, VerifiedBadge } from "@/components/tsug/bits";
import { FollowButton } from "@/components/tsug/FollowButton";
import { PostCard } from "@/components/tsug/PostCard";
import { searchQuery, trendingQuery } from "@/lib/social";

export const Route = createFileRoute("/buscar")({
  validateSearch: zodValidator(z.object({ q: fallback(z.string(), "").default("") })),
  head: () => ({
    meta: [
      { title: "Explorar — TsuGWeb" },
      { name: "description", content: "Busca otakus, publicaciones y #tags en TsuGWeb." },
      { property: "og:title", content: "Explorar — TsuGWeb" },
      { property: "og:description", content: "Busca otakus, publicaciones y #tags." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: SearchPage,
});

function SearchPage() {
  const { q } = Route.useSearch();
  const [term, setTerm] = useState(q);
  const navigate = useNavigate();
  const res = useQuery({ ...searchQuery(q), enabled: q.length > 0 });
  const trending = useQuery(trendingQuery());
  return (
    <AppShell>
      <form
        onSubmit={(e) => { e.preventDefault(); navigate({ to: "/buscar", search: { q: term } }); }}
        className="sticky top-0 z-30 border-b border-border bg-background/85 p-3 backdrop-blur"
      >
        <div className="flex items-center gap-2 rounded-full border border-border bg-card px-4 py-2.5 focus-within:border-primary">
          <Search className="size-4 text-muted-foreground" />
          <input key={q} defaultValue={q} onChange={(e) => setTerm(e.target.value)} placeholder="Buscar usuarios, posts, #tags" aria-label="Buscar en TsuGWeb" className="w-full bg-transparent outline-hidden" />
        </div>
      </form>
      {!q ? (
        <div className="p-4">
          <h2 className="mb-2 font-display text-lg font-bold">Tendencias</h2>
          {(trending.data ?? []).map(([t, n]) => (
            <Link key={t} to="/buscar" search={{ q: t }} className="block rounded-lg px-2 py-2 hover:bg-card">
              <p className="font-semibold text-primary">{t}</p><p className="text-xs text-muted-foreground">{n} publicaciones</p>
            </Link>
          ))}
        </div>
      ) : res.isPending ? (
        <p className="p-6 text-muted-foreground">Buscando…</p>
      ) : (
        <>
          {(res.data?.users ?? []).length > 0 && (
            <section className="border-b border-border p-4">
              <h2 className="mb-2 font-semibold">Usuarios</h2>
              {res.data?.users.map((u) => (
                <div key={u.id} className="grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-3 py-2">
                  <Avatar src={u.avatar_url} name={u.display_name} />
                  <Link to="/u/$handle" params={{ handle: u.handle }} className="min-w-0">
                    <p className="flex items-center gap-1 truncate font-semibold">{u.display_name}{u.tsug_verified && <VerifiedBadge badge={u.verification_badge} />}</p>
                    <p className="truncate text-sm text-muted-foreground">@{u.handle}</p>
                  </Link>
                  <FollowButton profileId={u.id} />
                </div>
              ))}
            </section>
          )}
          {(res.data?.posts ?? []).map((p) => <PostCard key={p.id} post={p} />)}
          {res.data && res.data.users.length === 0 && res.data.posts.length === 0 && (
            <p className="p-10 text-center text-muted-foreground">Sin resultados para “{q}”.</p>
          )}
        </>
      )}
    </AppShell>
  );
}
