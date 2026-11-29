import { useEffect, useRef, useState } from "react";
import { Link } from "@tanstack/react-router";
import { Bookmark, Heart, MessageCircle, Pause, Play, Repeat2, Volume2, VolumeX } from "lucide-react";
import { useAuth } from "@/hooks/use-auth";
import { useActions } from "@/hooks/use-actions";
import type { Post } from "@/lib/social";
import { Avatar, VerifiedBadge } from "./bits";
import { cn } from "@/lib/utils";

function Clip({ post }: { post: Post }) {
  const ref = useRef<HTMLVideoElement>(null);
  const [playing, setPlaying] = useState(false);
  const [muted, setMuted] = useState(true);
  const { likes, reposts, bookmarks } = useAuth();
  const a = useActions();

  useEffect(() => {
    const v = ref.current;
    if (!v) return;
    const obs = new IntersectionObserver(
      ([e]) => {
        if (e?.isIntersecting) v.play().then(() => setPlaying(true)).catch(() => setPlaying(false));
        else {
          v.pause();
          setPlaying(false);
        }
      },
      { threshold: 0.7 },
    );
    obs.observe(v);
    return () => obs.disconnect();
  }, []);

  const toggle = () => {
    const v = ref.current;
    if (!v) return;
    if (v.paused) v.play().then(() => setPlaying(true));
    else {
      v.pause();
      setPlaying(false);
    }
  };
  const side = "flex flex-col items-center gap-1 text-xs";
  return (
    <section className="relative h-[calc(100dvh-8rem)] snap-start overflow-hidden border-b border-border bg-surface sm:h-[calc(100dvh-6rem)]">
      <video ref={ref} src={post.media_url ?? undefined} loop muted={muted} playsInline preload="metadata" onClick={toggle} className="h-full w-full object-contain" />
      {!playing && (
        <button onClick={toggle} aria-label="Reproducir" className="absolute inset-0 m-auto grid size-16 place-items-center rounded-full bg-background/60">
          <Play className="size-8" />
        </button>
      )}
      <div className="absolute bottom-0 left-0 right-16 bg-linear-to-t from-background/90 to-transparent p-4">
        <Link to="/u/$handle" params={{ handle: post.author.handle }} className="flex items-center gap-2 font-semibold">
          <Avatar src={post.author.avatar_url} name={post.author.display_name} className="size-8" />
          @{post.author.handle}
          {post.author.tsug_verified && <VerifiedBadge badge={post.author.verification_badge} />}
        </Link>
        <p className="mt-2 line-clamp-3 text-sm">{post.content}</p>
      </div>
      <div className="absolute bottom-6 right-3 flex flex-col gap-4">
        <button onClick={() => a.toggleLike(post.id)} className={cn(side, likes.has(post.id) && "text-chart-3")} aria-label="Me gusta">
          <Heart className={cn("size-7", likes.has(post.id) && "fill-current")} />{post.likes}
        </button>
        <Link to="/post/$postId" params={{ postId: post.id }} className={side} aria-label="Comentarios">
          <MessageCircle className="size-7" />{post.comments}
        </Link>
        <button onClick={() => a.toggleRepost(post.id)} className={cn(side, reposts.has(post.id) && "text-chart-4")} aria-label="Repostear">
          <Repeat2 className="size-7" />{post.reposts}
        </button>
        <button onClick={() => a.toggleBookmark(post.id)} className={cn(side, bookmarks.has(post.id) && "text-primary")} aria-label="Guardar">
          <Bookmark className={cn("size-7", bookmarks.has(post.id) && "fill-current")} />
        </button>
        <button onClick={() => setMuted((m) => !m)} className={side} aria-label={muted ? "Activar sonido" : "Silenciar"}>
          {muted ? <VolumeX className="size-6" /> : <Volume2 className="size-6" />}
        </button>
        {playing && (
          <button onClick={toggle} className={side} aria-label="Pausar">
            <Pause className="size-6" />
          </button>
        )}
      </div>
    </section>
  );
}

export function ClipsFeed({ posts }: { posts: Post[] }) {
  if (posts.length === 0)
    return (
      <div className="px-6 py-16 text-center text-muted-foreground">
        <p className="text-lg font-semibold text-foreground">Aún no hay clips 🎬</p>
        <p className="mt-1 text-sm">Sube un video corto de anime, cosplay o VTubers y aparecerá aquí.</p>
      </div>
    );
  return (
    <div className="no-scrollbar h-[calc(100dvh-8rem)] snap-y snap-mandatory overflow-y-auto sm:h-[calc(100dvh-6rem)]">
      {posts.map((p) => <Clip key={p.id} post={p} />)}
    </div>
  );
}
