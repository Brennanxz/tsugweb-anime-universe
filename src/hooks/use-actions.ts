import { useQueryClient } from "@tanstack/react-query";
import { useNavigate } from "@tanstack/react-router";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "./use-auth";

export function useActions() {
  const { profile, likes, reposts, bookmarks, following, refresh } = useAuth();
  const qc = useQueryClient();
  const navigate = useNavigate();

  const need = () => {
    if (!profile) {
      toast("Inicia sesión para interactuar en TsuGWeb");
      navigate({ to: "/auth" });
      return null;
    }
    return profile.id;
  };
  const after = () => {
    refresh();
    qc.invalidateQueries({ queryKey: ["feed"] });
    qc.invalidateQueries({ queryKey: ["post"] });
    qc.invalidateQueries({ queryKey: ["profile"] });
  };
  const toggle = async (table: "likes" | "reposts" | "bookmarks", set: Set<string>, postId: string) => {
    const pid = need();
    if (!pid) return;
    const { error } = set.has(postId)
      ? await supabase.from(table).delete().eq("post_id", postId).eq("profile_id", pid)
      : await supabase.from(table).insert({ post_id: postId, profile_id: pid });
    if (error) toast.error("No se pudo completar la acción");
    after();
  };

  return {
    toggleLike: (id: string) => toggle("likes", likes, id),
    toggleRepost: (id: string) => toggle("reposts", reposts, id),
    toggleBookmark: (id: string) => {
      if (profile) toast(bookmarks.has(id) ? "Quitado de guardados" : "Guardado ✨");
      return toggle("bookmarks", bookmarks, id);
    },
    toggleFollow: async (targetId: string) => {
      const pid = need();
      if (!pid || pid === targetId) return;
      const { error } = following.includes(targetId)
        ? await supabase.from("follows").delete().eq("follower_id", pid).eq("following_id", targetId)
        : await supabase.from("follows").insert({ follower_id: pid, following_id: targetId });
      if (error) toast.error("No se pudo completar la acción");
      after();
    },
  };
}
