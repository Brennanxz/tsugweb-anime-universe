import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { RECOMMEND_KINDS } from "./community";
import { assertBrennan } from "./brennan";

export const recommend = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) =>
    z.object({ kind: z.enum(RECOMMEND_KINDS), prompt: z.string().trim().min(3).max(600) }).parse(d),
  )
  .handler(async ({ data }) => {
    const { recommendText } = await import("./recommender.server");
    return recommendText(data.kind, data.prompt);
  });

const botInput = z.object({
  title: z.string().trim().min(3).max(120),
  body: z.string().trim().min(3).max(3000),
  kind: z.enum(["tutorial", "update", "notice"]),
  mediaUrl: z.string().url().optional(),
  mediaType: z.enum(["image", "video"]).optional(),
});

export const publishBotUpdate = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => botInput.parse(d))
  .handler(async ({ data, context }) => {
    await assertBrennan(context.supabase);
    const base = (process.env["SUPABASE_URL"] ?? "").replace(/\/$/, "");
    if (data.mediaUrl && (!base || !data.mediaUrl.startsWith(`${base}/storage/v1/object/sign/media/${context.userId}/`))) {
      throw new Error("Archivo no válido.");
    }
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { error } = await supabaseAdmin.from("bot_updates").insert({
      title: data.title,
      body: data.body,
      kind: data.kind,
      media_url: data.mediaUrl ?? null,
      media_type: data.mediaUrl ? (data.mediaType ?? "image") : null,
    });
    if (error) throw new Error("No se pudo guardar el aviso del bot.");
    const { data: bot } = await supabaseAdmin.from("profiles").select("id").eq("handle", "bottsugweb").maybeSingle();
    if (!bot) throw new Error("No existe la cuenta Bot TsuGWeb.");
    const { error: postError } = await supabaseAdmin.from("posts").insert({
      author_id: bot.id,
      content: `📢 ${data.title}\n\n${data.body}`,
      category: "anime",
      media_url: data.mediaUrl ?? null,
      media_type: data.mediaUrl ? (data.mediaType ?? "image") : null,
    });
    if (postError) {
      console.error("bot feed post failed", postError);
      throw new Error("El aviso se guardó, pero no se pudo publicar en el feed.");
    }
    return { ok: true };
  });

export const adminListFeedback = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    await assertBrennan(context.supabase);
    const { data } = await context.supabase
      .from("app_feedback")
      .select("id, kind, subject, body, status, admin_note, created_at, profile:profiles!app_feedback_profile_id_fkey(handle, display_name, avatar_url)")
      .order("created_at", { ascending: false })
      .limit(500);
    return (data ?? []) as unknown as {
      id: string; kind: string; subject: string; body: string; status: string; admin_note: string; created_at: string;
      profile: { handle: string; display_name: string; avatar_url: string | null };
    }[];
  });

export const adminUpdateFeedback = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) =>
    z.object({ id: z.string().uuid(), status: z.enum(["new", "reviewing", "resolved"]), note: z.string().max(1000) }).parse(d),
  )
  .handler(async ({ data, context }) => {
    await assertBrennan(context.supabase);
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { error } = await supabaseAdmin.from("app_feedback").update({ status: data.status, admin_note: data.note }).eq("id", data.id);
    if (error) throw new Error("No se pudo actualizar");
    return { ok: true };
  });

const draftInput = z.object({
  title: z.string().trim().min(3).max(120),
  body: z.string().trim().min(3).max(3000),
  kind: z.enum(["tutorial", "update", "notice"]),
});
const DRAFT_LABEL = { tutorial: "Tutorial", update: "Próximamente", notice: "Aviso" } as const;

/** Bot TsuGWeb sends a prepared draft to Brennanxz's private chat for review before publishing. */
export const sendBotDraft = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => draftInput.parse(d))
  .handler(async ({ data, context }) => {
    await assertBrennan(context.supabase);
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data: roomId } = await supabaseAdmin.rpc("bot_brennan_room");
    const { data: bot } = await supabaseAdmin.from("profiles").select("id").eq("handle", "bottsugweb").maybeSingle();
    if (!roomId || !bot) throw new Error("No se encontró el chat del bot.");
    const { error } = await supabaseAdmin.from("chat_messages").insert({
      room_id: roomId as string,
      sender_id: bot.id,
      body: `📝 BORRADOR (${DRAFT_LABEL[data.kind]}): ${data.title}\n\n${data.body}\n\nRevísalo y publícalo desde la sección Bot TsuGWeb cuando esté listo.`,
    });
    if (error) throw new Error("No se pudo enviar el borrador.");
    return { roomId: roomId as string };
  });
