import { Link } from "@tanstack/react-router";
import { Bookmark, Heart, MessageCircle, Repeat2, Share2, Trash2 } from "lucide-react";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/use-auth";
import { useActions } from "@/hooks/use-actions";
import type { Post } from "@/lib/social";
import { CATEGORIES } from "@/lib/otaku-filter";
import { Avatar, AuthorLine, timeAgo } from "./bits";
import { cn } from "@/lib/utils";

export function renderContent(text: string) {
  return text.split(/(#[\p{L}\p{N}_]+)/u).map((part, i) =>
    part.startsWith("#") ? (
      <Link key={i} to="/buscar" search={{ q: part }} className="text-primary hover:underline">
        {part}
      </Link>
    ) : (
      <span key={i}>{part}</span>
    ),
  );
}

export function PostActions({ post }: { post: Post }) {
  const { likes, reposts, bookmarks } = useAuth();
  const a = useActions();
  const liked = likes.has(post.id);
  const reposted = reposts.has(post.id);
  const saved = bookmarks.has(post.id);
  const share = async () => {
    const url = `${window.location.origin}/post/${post.id}`;
    if (navigator.share) {
      try {
        await navigator.share({ title: "TsuGWeb", url });
      } catch {
        /* cancelado */
      }
    } else {
      await navigator.clipboard.writeText(url);
      toast("Enlace copiado 🔗");
    }
  };
  const btn = "flex items-center gap-1.5 rounded-full px-2 py-1.5 text-sm text-muted-foreground transition-colors";
  return (
    <div className="mt-3 flex items-center justify-between">
      <Link to="/post/$postId" params={{ postId: post.id }} className={cn(btn, "hover:text-primary")} aria-label="Comentarios">
        <MessageCircle className="size-4" /> {post.comments}
      </Link>
      <button onClick={() => a.toggleRepost(post.id)} className={cn(btn, "hover:text-chart-4", reposted && "text-chart-4")} aria-label="Repostear">
        <Repeat2 className="size-4" /> {post.reposts}
      </button>
      <button onClick={() => a.toggleLike(post.id)} className={cn(btn, "hover:text-chart-3", liked && "text-chart-3")} aria-label="Me gusta">
        <Heart className={cn("size-4", liked && "fill-current")} /> {post.likes}
      </button>
      <button onClick={() => a.toggleBookmark(post.id)} className={cn(btn, "hover:text-primary", saved && "text-primary")} aria-label="Guardar">
        <Bookmark className={cn("size-4", saved && "fill-current")} />
      </button>
      <button onClick={share} className={cn(btn, "hover:text-primary")} aria-label="Compartir">
        <Share2 className="size-4" />
      </button>
    </div>
  );
}

export function PostCard({ post }: { post: Post }) {
  const { profile, isAdmin } = useAuth();
  const qc = useQueryClient();
  const cat = CATEGORIES.find((c) => c.id === post.category)?.label ?? post.category;
  const canDelete = profile?.id === post.author.id || isAdmin;
  const del = async () => {
    if (!confirm("¿Eliminar esta publicación?")) return;
    const { error } = await supabase.from("posts").delete().eq("id", post.id);
    if (error) toast.error("No se pudo eliminar");
    else toast("Publicación eliminada");
    qc.invalidateQueries();
  };
  return (
    <article className="border-b border-border px-4 py-4 transition-colors hover:bg-card/40">
      <div className="flex gap-3">
        <Link to="/u/$handle" params={{ handle: post.author.handle }}>
          <Avatar src={post.author.avatar_url} name={post.author.display_name || post.author.handle} />
        </Link>
        <div className="min-w-0 flex-1">
          <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-2">
            <AuthorLine author={post.author} extra={timeAgo(post.created_at)} />
            <div className="flex items-center gap-1">
              <span className="rounded-full border border-border px-2 py-0.5 text-[11px] text-primary">{cat}</span>
              {canDelete && (
                <button onClick={del} aria-label="Eliminar publicación" className="rounded-full p-1 text-muted-foreground hover:text-destructive">
                  <Trash2 className="size-3.5" />
                </button>
              )}
            </div>
          </div>
          <p className="mt-1 whitespace-pre-wrap break-words text-[15px] leading-relaxed">{renderContent(post.content)}</p>
          {post.media_url && (
            <div className="mt-3 overflow-hidden rounded-2xl border border-border">
              {post.media_type === "video" ? (
                <video src={post.media_url} controls playsInline preload="none" className="max-h-[560px] w-full bg-surface" />
              ) : (
                <img src={post.media_url} alt="" loading="lazy" className="max-h-[560px] w-full object-cover" />
              )}
            </div>
          )}
          <PostActions post={post} />
        </div>
      </div>
    </article>
  );
}
