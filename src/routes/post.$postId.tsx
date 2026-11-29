import { useState } from "react";
import { createFileRoute, Link, notFound, useRouter, type ErrorComponentProps } from "@tanstack/react-router";
import { useQuery, useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { ArrowLeft } from "lucide-react";
import { toast } from "sonner";
import { AppShell } from "@/components/tsug/AppShell";
import { Avatar, AuthorLine, timeAgo } from "@/components/tsug/bits";
import { PostCard } from "@/components/tsug/PostCard";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/use-auth";
import { commentsQuery, postQuery } from "@/lib/social";

export const Route = createFileRoute("/post/$postId")({
  loader: async ({ context, params }) => {
    const p = await context.queryClient.ensureQueryData(postQuery(params.postId));
    if (!p) throw notFound();
    return { author: p.author.display_name, handle: p.author.handle, text: p.content.slice(0, 150), image: p.media_type === "image" ? p.media_url : null };
  },
  head: ({ loaderData }) => ({
    meta: loaderData
      ? [
          { title: `${loaderData.author} en TsuGWeb: "${loaderData.text.slice(0, 60)}"` },
          { name: "description", content: loaderData.text },
          { property: "og:title", content: `${loaderData.author} (@${loaderData.handle}) en TsuGWeb` },
          { property: "og:description", content: loaderData.text },
          { property: "og:type", content: "article" },
          { name: "twitter:card", content: "summary_large_image" },
          ...(loaderData.image?.startsWith("https://") ? [{ property: "og:image", content: loaderData.image }, { name: "twitter:image", content: loaderData.image }] : []),
        ]
      : [{ title: "Publicación — TsuGWeb" }, { name: "robots", content: "noindex" }],
  }),
  component: PostPage,
  notFoundComponent: () => <AppShell><p className="p-10 text-center text-muted-foreground">Esta publicación no existe.</p></AppShell>,
  errorComponent: ({ error }: ErrorComponentProps) => <AppShell><p className="p-10 text-center text-muted-foreground">Error: {error instanceof Error ? error.message : ""}</p></AppShell>,
});

function PostPage() {
  const { postId } = Route.useParams();
  const { data: post } = useSuspenseQuery(postQuery(postId));
  const comments = useQuery(commentsQuery(postId));
  const { profile } = useAuth();
  const [text, setText] = useState("");
  const qc = useQueryClient();
  const router = useRouter();
  if (!post) return null;
  const send = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!profile || !text.trim()) return;
    const { error } = await supabase.from("comments").insert({ post_id: postId, author_id: profile.id, content: text.trim() });
    if (error) return void toast.error("No se pudo comentar");
    setText("");
    qc.invalidateQueries({ queryKey: ["comments", postId] });
    qc.invalidateQueries({ queryKey: ["post", postId] });
  };
  return (
    <AppShell>
      <div className="sticky top-0 z-30 flex items-center gap-4 border-b border-border bg-background/85 px-4 py-3 backdrop-blur">
        <button onClick={() => router.history.back()} aria-label="Volver"><ArrowLeft className="size-5" /></button>
        <h1 className="font-display text-lg font-bold">Publicación</h1>
      </div>
      <PostCard post={post} />
      {profile ? (
        <form onSubmit={send} className="flex gap-3 border-b border-border p-4">
          <Avatar src={profile.avatar_url} name={profile.display_name} />
          <input value={text} onChange={(e) => setText(e.target.value)} maxLength={500} placeholder="Escribe un comentario…" aria-label="Comentario" className="flex-1 bg-transparent outline-hidden" />
          <Button type="submit" size="sm" className="rounded-full bg-neon text-primary-foreground">Responder</Button>
        </form>
      ) : (
        <p className="border-b border-border p-4 text-sm text-muted-foreground"><Link to="/auth" className="text-primary">Inicia sesión</Link> para comentar.</p>
      )}
      {(comments.data ?? []).map((c) => (
        <div key={c.id} className="flex gap-3 border-b border-border px-4 py-3">
          <Avatar src={c.author.avatar_url} name={c.author.display_name} className="size-9" />
          <div className="min-w-0">
            <AuthorLine author={c.author} extra={timeAgo(c.created_at)} />
            <p className="whitespace-pre-wrap break-words text-[15px]">{c.content}</p>
          </div>
        </div>
      ))}
    </AppShell>
  );
}
