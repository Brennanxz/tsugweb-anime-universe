import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import type { User } from "@supabase/supabase-js";
import { supabase } from "@/integrations/supabase/client";

export type MyProfile = {
  id: string;
  handle: string;
  display_name: string;
  avatar_url: string | null;
  banner_url: string | null;
  bio: string;
  otaku_tags: string[];
  tsug_verified: boolean;
  verification_badge: string | null;
  accepted_legal_at: string | null;
};

type AuthCtx = {
  user: User | null;
  ready: boolean;
  profile: MyProfile | null;
  isAdmin: boolean;
  isBrennan: boolean;
  following: string[];
  likes: Set<string>;
  reposts: Set<string>;
  bookmarks: Set<string>;
  refresh: () => void;
};
const Ctx = createContext<AuthCtx | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [ready, setReady] = useState(false);
  const qc = useQueryClient();

  useEffect(() => {
    supabase.auth.getUser().then(({ data }) => {
      setUser(data.user ?? null);
      setReady(true);
    });
    const { data } = supabase.auth.onAuthStateChange((event, session) => {
      if (event !== "SIGNED_IN" && event !== "SIGNED_OUT" && event !== "USER_UPDATED") return;
      setUser(session?.user ?? null);
      qc.invalidateQueries({ queryKey: ["me"] });
    });
    return () => data.subscription.unsubscribe();
  }, [qc]);

  const me = useQuery({
    queryKey: ["me", user?.id],
    enabled: !!user,
    queryFn: async () => {
      const uid = user!.id;
      const { data: profile } = await supabase
        .from("profiles")
        .select("id, handle, display_name, avatar_url, banner_url, bio, otaku_tags, tsug_verified, verification_badge, accepted_legal_at")
        .eq("user_id", uid)
        .maybeSingle();
      if (!profile) return null;
      const [roles, f, l, r, b, br] = await Promise.all([
        supabase.from("user_roles").select("role").eq("user_id", uid),
        supabase.from("follows").select("following_id").eq("follower_id", profile.id),
        supabase.from("likes").select("post_id").eq("profile_id", profile.id),
        supabase.from("reposts").select("post_id").eq("profile_id", profile.id),
        supabase.from("bookmarks").select("post_id").eq("profile_id", profile.id),
        supabase.rpc("is_brennan"),
      ]);
      return {
        profile: profile as MyProfile,
        isAdmin: (roles.data ?? []).some((x) => x.role === "admin"),
        isBrennan: br.data === true,
        following: (f.data ?? []).map((x) => x.following_id),
        likes: new Set((l.data ?? []).map((x) => x.post_id)),
        reposts: new Set((r.data ?? []).map((x) => x.post_id)),
        bookmarks: new Set((b.data ?? []).map((x) => x.post_id)),
      };
    },
  });

  const d = user ? me.data : null;
  const value: AuthCtx = {
    user,
    ready,
    profile: d?.profile ?? null,
    isAdmin: d?.isAdmin ?? false,
    isBrennan: d?.isBrennan ?? false,
    following: d?.following ?? [],
    likes: d?.likes ?? new Set(),
    reposts: d?.reposts ?? new Set(),
    bookmarks: d?.bookmarks ?? new Set(),
    refresh: () => qc.invalidateQueries({ queryKey: ["me"] }),
  };
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useAuth() {
  const v = useContext(Ctx);
  if (!v) throw new Error("useAuth outside AuthProvider");
  return v;
}
