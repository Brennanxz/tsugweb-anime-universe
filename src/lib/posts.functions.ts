import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { OTAKU_BLOCK_MESSAGE } from "./otaku-filter";
import { BADGE_OPTIONS } from "./badges";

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
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const [{ data: profiles }, { data: follows }] = await Promise.all([
      supabaseAdmin
        .from("profiles")
        .select("id, user_id, handle, display_name, avatar_url, tsug_verified, verification_badge, created_at")
        .not("user_id", "is", null)
        .order("created_at", { ascending: false })
        .limit(1000),
      supabaseAdmin.from("follows").select("follower_id, following_id").limit(100000),
    ]);
    const followers = new Map<string, number>();
    const following = new Map<string, number>();
    for (const f of follows ?? []) {
      followers.set(f.following_id, (followers.get(f.following_id) ?? 0) + 1);
      following.set(f.follower_id, (following.get(f.follower_id) ?? 0) + 1);
    }
    return (profiles ?? []).map(({ user_id: _u, ...p }) => ({
      ...p,
      followers: followers.get(p.id) ?? 0,
      following: following.get(p.id) ?? 0,
    }));
  });

export const adminSetVerified = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) =>
    z.object({ profileId: z.string().uuid(), verified: z.boolean(), badge: z.enum(BADGE_OPTIONS).optional() }).parse(d),
  )
  .handler(async ({ data, context }) => {
    await assertAdmin(context.supabase, context.userId);
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { error } = await supabaseAdmin
      .from("profiles")
      .update({ tsug_verified: data.verified, verification_badge: data.verified ? (data.badge ?? "creator") : null })
      .eq("id", data.profileId);
    if (error) throw new Error("No se pudo actualizar");
    return { ok: true };
  });

export const adminListRequests = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    await assertAdmin(context.supabase, context.userId);
    const { data } = await context.supabase
      .from("verify_requests")
      .select("id, stage_name, platform, proof, will_promote, promotion_details, status, created_at, profile:profiles!verify_requests_profile_id_fkey(id, handle, display_name, avatar_url, tsug_verified, verification_badge)")
      .order("created_at", { ascending: false })
      .limit(500);
    return (data ?? []) as unknown as {
      id: string; stage_name: string; platform: string; proof: string; will_promote: boolean; promotion_details: string;
      status: string; created_at: string;
      profile: { id: string; handle: string; display_name: string; avatar_url: string | null; tsug_verified: boolean; verification_badge: string | null };
    }[];
  });

export const adminDecideRequest = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) =>
    z.object({ requestId: z.string().uuid(), approve: z.boolean(), badge: z.enum(BADGE_OPTIONS).optional() }).parse(d),
  )
  .handler(async ({ data, context }) => {
    await assertAdmin(context.supabase, context.userId);
    const { data: req } = await context.supabase.from("verify_requests").select("profile_id").eq("id", data.requestId).maybeSingle();
    if (!req) throw new Error("Solicitud no encontrada");
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    await supabaseAdmin.from("verify_requests").update({ status: data.approve ? "approved" : "rejected" }).eq("id", data.requestId);
    if (data.approve) {
      await supabaseAdmin
        .from("profiles")
        .update({ tsug_verified: true, verification_badge: data.badge ?? "creator" })
        .eq("id", req.profile_id);
    }
    return { ok: true };
  });
