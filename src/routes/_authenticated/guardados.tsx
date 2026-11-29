import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { AppShell } from "@/components/tsug/AppShell";
import { PostCard } from "@/components/tsug/PostCard";
import { useAuth } from "@/hooks/use-auth";
import { fetchPostsByIds } from "@/lib/social";
import { supabase } from "@/integrations/supabase/client";

export const Route = createFileRoute("/_authenticated/guardados")({
  head: () => ({
    meta: [
      { title: "Guardados — TsuGWeb" },
      { name: "description", content: "Tus publicaciones guardadas en TsuGWeb." },
      { property: "og:title", content: "Guardados — TsuGWeb" },
      { property: "og:description", content: "Tus publicaciones guardadas." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Saved,
});

function Saved() {
  const { profile, bookmarks } = useAuth();
  const q = useQuery({
    queryKey: ["bookmarks-list", profile?.id, [...bookmarks].join(",")],
    enabled: !!profile,
    queryFn: async () => {
      const { data } = await supabase.from("bookmarks").select("post_id").eq("profile_id", profile!.id).order("created_at", { ascending: false });
      return fetchPostsByIds((data ?? []).map((b) => b.post_id));
    },
  });
  return (
    <AppShell>
      <h1 className="sticky top-0 z-30 border-b border-border bg-background/85 px-4 py-4 font-display text-lg font-bold backdrop-blur">Guardados</h1>
      {q.isPending ? <p className="p-6 text-muted-foreground">Cargando…</p> : (q.data ?? []).length === 0 ? (
        <p className="p-10 text-center text-muted-foreground">Aún no guardaste nada. Toca el ícono de marcador en cualquier publicación.</p>
      ) : (q.data ?? []).map((p) => <PostCard key={p.id} post={p} />)}
    </AppShell>
  );
}
