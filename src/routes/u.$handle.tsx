import { createFileRoute, Link, notFound, type ErrorComponentProps } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import { CalendarDays } from "lucide-react";
import { AppShell } from "@/components/tsug/AppShell";
import { Avatar, VerifiedBadge } from "@/components/tsug/bits";
import { FollowButton } from "@/components/tsug/FollowButton";
import { PostCard } from "@/components/tsug/PostCard";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/hooks/use-auth";
import { COVER_URL } from "@/lib/assets";
import { profileQuery } from "@/lib/social";
import { BADGE_LABELS } from "@/lib/badges";

export const Route = createFileRoute("/u/$handle")({
  loader: async ({ context, params }) => {
    const d = await context.queryClient.ensureQueryData(profileQuery(params.handle));
    if (!d) throw notFound();
    return { name: d.profile.display_name, handle: d.profile.handle, bio: d.profile.bio };
  },
  head: ({ loaderData }) => ({
    meta: loaderData
      ? [
          { title: `${loaderData.name} (@${loaderData.handle}) — TsuGWeb` },
          { name: "description", content: loaderData.bio || `Perfil otaku de @${loaderData.handle} en TsuGWeb.` },
          { property: "og:title", content: `${loaderData.name} (@${loaderData.handle})` },
          { property: "og:description", content: loaderData.bio || "Perfil en TsuGWeb" },
          { property: "og:type", content: "profile" },
          { name: "twitter:card", content: "summary" },
        ]
      : [{ title: "Perfil — TsuGWeb" }, { name: "robots", content: "noindex" }],
  }),
  component: ProfilePage,
  notFoundComponent: () => (
    <AppShell><p className="p-10 text-center text-muted-foreground">Este perfil no existe.</p></AppShell>
  ),
  errorComponent: ({ error }: ErrorComponentProps) => (
    <AppShell><p className="p-10 text-center text-muted-foreground">No se pudo cargar el perfil. {error instanceof Error ? error.message : ""}</p></AppShell>
  ),
});

function Stat({ n, label }: { n: number; label: string }) {
  return (
    <div className="text-center">
      <p className="text-lg font-bold">{n}</p>
      <p className="text-xs text-muted-foreground">{label}</p>
    </div>
  );
}

function ProfilePage() {
  const { handle } = Route.useParams();
  const { data } = useSuspenseQuery(profileQuery(handle));
  const { profile: me } = useAuth();
  if (!data) return null;
  const p = data.profile;
  const isMe = me?.id === p.id;
  return (
    <AppShell>
      <div className="relative">
        <img src={p.banner_url || COVER_URL} alt="" className="aspect-[3/1] w-full object-cover" />
        <div className="absolute -bottom-12 left-4">
          <Avatar src={p.avatar_url} name={p.display_name} className="size-24 ring-4 ring-background" />
        </div>
      </div>
      <div className="flex justify-end px-4 pt-3">
        {isMe ? (
          <Button asChild variant="outline" className="rounded-full"><Link to="/editar-perfil">Editar perfil</Link></Button>
        ) : (
          <FollowButton profileId={p.id} className="px-5" />
        )}
      </div>
      <div className="px-4 pb-4 pt-4">
        <h1 className="flex items-center gap-1.5 text-xl font-bold">
          {p.display_name}
          {p.tsug_verified && <VerifiedBadge badge={p.verification_badge} className="size-5" />}
        </h1>
        <p className="text-muted-foreground">@{p.handle}</p>
        {p.tsug_verified && (
          <p className="mt-1 text-xs font-semibold text-neon">TsuG verify{p.verification_badge ? ` · ${BADGE_LABELS[p.verification_badge] ?? p.verification_badge}` : ""}</p>
        )}
        {p.bio && <p className="mt-3 whitespace-pre-wrap">{p.bio}</p>}
        {p.otaku_tags.length > 0 && (
          <div className="mt-3 flex flex-wrap gap-1.5">
            {p.otaku_tags.map((t) => (
              <span key={t} className="rounded-full border border-accent/50 bg-accent/10 px-2.5 py-0.5 text-xs text-accent-foreground">#{t}</span>
            ))}
          </div>
        )}
        <p className="mt-3 flex items-center gap-1 text-sm text-muted-foreground">
          <CalendarDays className="size-4" /> Se unió en {new Date(p.created_at).toLocaleDateString("es", { month: "long", year: "numeric" })}
        </p>
        <div className="mt-4 grid grid-cols-3 rounded-2xl border border-border bg-card py-3">
          <Stat n={data.postsCount} label="Publicaciones" />
          <Stat n={data.followers} label="Seguidores" />
          <Stat n={data.following} label="Siguiendo" />
        </div>
      </div>
      <div className="border-t border-border">
        {data.posts.length === 0 ? (
          <p className="p-10 text-center text-muted-foreground">Aún no hay publicaciones.</p>
        ) : (
          data.posts.map((post) => <PostCard key={post.id} post={post} />)
        )}
      </div>
    </AppShell>
  );
}
