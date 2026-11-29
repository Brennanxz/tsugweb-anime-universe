import { queryOptions } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";

export const AUTHOR_FIELDS = "id, handle, display_name, avatar_url, tsug_verified, verification_badge";
const POST_SELECT = `id, content, category, media_url, media_type, created_at, author:profiles!posts_author_id_fkey(${AUTHOR_FIELDS}), likes(count), comments(count), reposts(count)`;

export type Author = {
  id: string;
  handle: string;
  display_name: string;
  avatar_url: string | null;
  tsug_verified: boolean;
  verification_badge: string | null;
};
export type Post = {
  id: string;
  content: string;
  category: string;
  media_url: string | null;
  media_type: string | null;
  created_at: string;
  author: Author;
  likes: number;
  comments: number;
  reposts: number;
};

type RawPost = Omit<Post, "likes" | "comments" | "reposts" | "author"> & {
  author: Author | null;
  likes: { count: number }[];
  comments: { count: number }[];
  reposts: { count: number }[];
};
function normalize(rows: unknown): Post[] {
  return ((rows ?? []) as RawPost[])
    .filter((r) => r.author)
    .map((r) => ({
      ...r,
      author: r.author as Author,
      likes: r.likes[0]?.count ?? 0,
      comments: r.comments[0]?.count ?? 0,
      reposts: r.reposts[0]?.count ?? 0,
    }));
}

export type FeedKind = "para-ti" | "siguiendo" | "clips";

export const feedQuery = (kind: FeedKind, category: string, followingIds: string[] | null) =>
  queryOptions({
    queryKey: ["feed", kind, category, followingIds],
    queryFn: async () => {
      let q = supabase.from("posts").select(POST_SELECT).order("created_at", { ascending: false }).limit(60);
      if (category !== "todo") q = q.eq("category", category);
      if (kind === "clips") q = q.eq("media_type", "video");
      if (kind === "siguiendo") {
        if (!followingIds || followingIds.length === 0) return [];
        q = q.in("author_id", followingIds);
      }
      const { data, error } = await q;
      if (error) throw error;
      return normalize(data);
    },
  });

export async function fetchPost(id: string): Promise<Post | null> {
  const { data, error } = await supabase.from("posts").select(POST_SELECT).eq("id", id).maybeSingle();
  if (error) throw error;
  return data ? (normalize([data])[0] ?? null) : null;
}

export async function fetchPostsByIds(ids: string[]): Promise<Post[]> {
  if (ids.length === 0) return [];
  const { data, error } = await supabase.from("posts").select(POST_SELECT).in("id", ids);
  if (error) throw error;
  const list = normalize(data);
  return ids.map((id) => list.find((p) => p.id === id)).filter((p): p is Post => !!p);
}

export const postQuery = (id: string) => queryOptions({ queryKey: ["post", id], queryFn: () => fetchPost(id) });

export const commentsQuery = (postId: string) =>
  queryOptions({
    queryKey: ["comments", postId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("comments")
        .select(`id, content, created_at, author:profiles!comments_author_id_fkey(${AUTHOR_FIELDS})`)
        .eq("post_id", postId)
        .order("created_at");
      if (error) throw error;
      return (data ?? []) as unknown as { id: string; content: string; created_at: string; author: Author }[];
    },
  });

export const profileQuery = (handle: string) =>
  queryOptions({
    queryKey: ["profile", handle],
    queryFn: async () => {
      const { data: p, error } = await supabase
        .from("profiles")
        .select("id, user_id, handle, display_name, avatar_url, banner_url, bio, otaku_tags, tsug_verified, verification_badge, created_at")
        .eq("handle", handle.toLowerCase())
        .maybeSingle();
      if (error) throw error;
      if (!p) return null;
      const [followers, following, posts, list] = await Promise.all([
        supabase.from("follows").select("follower_id", { count: "exact", head: true }).eq("following_id", p.id),
        supabase.from("follows").select("following_id", { count: "exact", head: true }).eq("follower_id", p.id),
        supabase.from("posts").select("id", { count: "exact", head: true }).eq("author_id", p.id),
        supabase.from("posts").select(POST_SELECT).eq("author_id", p.id).order("created_at", { ascending: false }).limit(60),
      ]);
      return {
        profile: p,
        followers: followers.count ?? 0,
        following: following.count ?? 0,
        postsCount: posts.count ?? 0,
        posts: normalize(list.data),
      };
    },
  });

export const searchQuery = (term: string) =>
  queryOptions({
    queryKey: ["search", term],
    queryFn: async () => {
      const t = term.replace(/[%,()]/g, "").trim();
      if (!t) return { users: [] as Author[], posts: [] as Post[] };
      const clean = t.replace(/^[@#]/, "");
      const [u, p] = await Promise.all([
        supabase.from("profiles").select(AUTHOR_FIELDS).or(`handle.ilike.%${clean}%,display_name.ilike.%${clean}%`).limit(20),
        supabase.from("posts").select(POST_SELECT).ilike("content", `%${t.startsWith("@") ? clean : t}%`).order("created_at", { ascending: false }).limit(30),
      ]);
      return { users: (u.data ?? []) as Author[], posts: normalize(p.data) };
    },
  });

export const trendingQuery = () =>
  queryOptions({
    queryKey: ["trending"],
    queryFn: async () => {
      const { data } = await supabase.from("posts").select("content").order("created_at", { ascending: false }).limit(300);
      const counts = new Map<string, number>();
      for (const r of data ?? []) {
        for (const m of r.content.match(/#[\p{L}\p{N}_]+/gu) ?? []) {
          const k = m.toLowerCase();
          counts.set(k, (counts.get(k) ?? 0) + 1);
        }
      }
      return [...counts.entries()].sort((a, b) => b[1] - a[1]).slice(0, 6);
    },
  });

export const verifiedCreatorsQuery = () =>
  queryOptions({
    queryKey: ["verified-creators"],
    queryFn: async () => {
      const { data } = await supabase.from("profiles").select(AUTHOR_FIELDS).eq("tsug_verified", true).limit(6);
      return (data ?? []) as Author[];
    },
  });

/** Upload a file to the user's media folder and return a long-lived signed URL. */
export async function uploadMedia(userId: string, file: File): Promise<string> {
  const ext = file.name.split(".").pop()?.toLowerCase() ?? "bin";
  const path = `${userId}/${crypto.randomUUID()}.${ext}`;
  const { error } = await supabase.storage.from("media").upload(path, file, { contentType: file.type });
  if (error) throw error;
  const { data, error: e2 } = await supabase.storage.from("media").createSignedUrl(path, 60 * 60 * 24 * 365 * 10);
  if (e2 || !data) throw e2 ?? new Error("upload");
  return data.signedUrl;
}
