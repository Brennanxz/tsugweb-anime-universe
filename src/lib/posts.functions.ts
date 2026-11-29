import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { OTAKU_BLOCK_MESSAGE } from "./otaku-filter";

const postInput = z.object({
  content: z.string().trim().min(3, "Escribe al menos 3 caracteres describiendo tu publicación.").max(1000),
  category: z.enum(["anime", "manga", "fanarts", "cosplay", "vtubers", "figuras", "gaming"]),
  mediaUrl: z.string().url().optional(),
  mediaType: z.enum(["image", "video"]).optional(),
});

export const createPost = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => postInput.parse(d))
  .handler(async ({ data, context }) => {
    const { data: profile } = await context.supabase.from("profiles").select("id").eq("user_id", context.userId).maybeSingle();
    if (!profile) return { ok: false as const, error: "No se encontró tu perfil." };
    if (data.mediaUrl) {
      const okPath = `/storage/v1/object/sign/media/${context.userId}/`;
      if (!data.mediaUrl.includes(okPath)) {
        return { ok: false as const, error: "Archivo no válido." };
      }
    }
    const { isOtakuContent } = await import("./otaku-filter.server");
    const ok = await isOtakuContent(data.content, data.category, data.mediaType === "image" ? data.mediaUrl : undefined);
    if (!ok) return { ok: false as const, error: OTAKU_BLOCK_MESSAGE };
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data: row, error } = await supabaseAdmin
      .from("posts")
      .insert({
        author_id: profile.id,
        content: data.content,
        category: data.category,
        media_url: data.mediaUrl ?? null,
        media_type: data.mediaType ?? null,
      })
      .select("id")
      .single();
    if (error) {
      console.error(error);
      return { ok: false as const, error: "No se pudo publicar. Inténtalo de nuevo." };
    }
    return { ok: true as const, id: row.id };
  });

async function assertAdmin(supabase: { rpc: (fn: "has_role", args: { _user_id: string; _role: "admin" }) => PromiseLike<{ data: boolean | null }> }, userId: string) {
  const { data } = await supabase.rpc("has_role", { _user_id: userId, _role: "admin" });
  if (!data) throw new Error("Acceso solo para administradores.");
}

export const adminListProfiles = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    await assertAdmin(context.supabase, context.userId);
    const { data } = await context.supabase
      .from("profiles")
      .select("id, handle, display_name, avatar_url, tsug_verified, verification_badge, created_at")
      .order("created_at", { ascending: false })
      .limit(500);
    return data ?? [];
  });

export const adminSetVerified = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => z.object({ profileId: z.string().uuid(), verified: z.boolean() }).parse(d))
  .handler(async ({ data, context }) => {
    await assertAdmin(context.supabase, context.userId);
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    await supabaseAdmin
      .from("profiles")
      .update({ tsug_verified: data.verified, verification_badge: data.verified ? "creator" : null })
      .eq("id", data.profileId)
      .or("verification_badge.is.null,verification_badge.neq.staff");
    return { ok: true };
  });
