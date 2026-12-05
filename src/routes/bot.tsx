import { useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { Bot, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { AppShell } from "@/components/tsug/AppShell";
import { timeAgo } from "@/components/tsug/bits";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/use-auth";
import { LOGO_URL } from "@/lib/assets";
import { publishBotUpdate, sendBotDraft } from "@/lib/community.functions";
import { uploadMedia } from "@/lib/social";

export const Route = createFileRoute("/bot")({
  head: () => ({
    meta: [
      { title: "Bot TsuGWeb — Tutoriales y novedades" },
      { name: "description", content: "Tutoriales, avisos y próximas novedades de TsuGWeb." },
      { property: "og:title", content: "Bot TsuGWeb" },
      { property: "og:description", content: "Tutoriales, avisos y novedades de TsuGWeb." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: BotPage,
});

const KIND = { tutorial: "Tutorial", update: "Próximamente", notice: "Aviso" } as const;

function PublishForm() {
  const { user } = useAuth();
  const qc = useQueryClient();
  const publish = useServerFn(publishBotUpdate);
  const sendDraft = useServerFn(sendBotDraft);
  const draft = useMutation({
    mutationFn: () => sendDraft({ data: { title, body, kind } }),
    onSuccess: () => toast.success("Borrador enviado a tus Chats Privados"),
    onError: () => toast.error("No se pudo enviar el borrador."),
  });
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [kind, setKind] = useState<keyof typeof KIND>("tutorial");
  const [file, setFile] = useState<File | null>(null);
  const m = useMutation({
    mutationFn: async () => {
      const mediaUrl = file ? await uploadMedia(user!.id, file) : undefined;
      const mediaType = file?.type.startsWith("video/") ? ("video" as const) : ("image" as const);
      return publish({ data: { title, body, kind, ...(mediaUrl ? { mediaUrl, mediaType } : {}) } });
    },
    onSuccess: () => { setTitle(""); setBody(""); setFile(null); toast.success("Publicado en el feed por Bot TsuGWeb"); qc.invalidateQueries({ queryKey: ["bot-updates"] }); qc.invalidateQueries({ queryKey: ["feed"] }); qc.invalidateQueries({ queryKey: ["posts"] }); },
    onError: (e) => toast.error(e instanceof Error && e.message ? e.message : "No se pudo publicar."),
  });
  return (
    <form onSubmit={(e) => { e.preventDefault(); m.mutate(); }} className="space-y-2 rounded-2xl border border-accent bg-accent/10 p-4">
      <p className="font-semibold">Publicar como Bot TsuGWeb</p>
      <Input value={title} onChange={(e) => setTitle(e.target.value)} maxLength={120} placeholder="Título" aria-label="Título del aviso" />
      <Textarea value={body} onChange={(e) => setBody(e.target.value)} maxLength={3000} placeholder="Contenido" aria-label="Contenido del aviso" />
      <div className="grid gap-2 sm:grid-cols-[auto_minmax(0,1fr)_auto_auto]">
        <select value={kind} onChange={(e) => setKind(e.target.value as keyof typeof KIND)} aria-label="Tipo de aviso" className="h-9 rounded-md border border-input bg-background px-2 text-sm">
          {Object.entries(KIND).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
        </select>
        <Input type="file" accept="image/*,video/mp4,video/webm" aria-label="Imagen o video" onChange={(e) => setFile(e.target.files?.[0] ?? null)} />
        <Button type="button" variant="outline" onClick={() => draft.mutate()} disabled={draft.isPending || title.trim().length < 3 || body.trim().length < 3}>
          {draft.isPending ? <Loader2 className="size-4 animate-spin" /> : "Enviar borrador a Mensajes"}
        </Button>
        <Button type="submit" disabled={m.isPending || title.trim().length < 3 || body.trim().length < 3} className="bg-neon text-primary-foreground">
          {m.isPending ? <Loader2 className="size-4 animate-spin" /> : "Publicar"}
        </Button>
      </div>
    </form>
  );
}

function BotPage() {
  const { isBrennan } = useAuth();
  const updates = useQuery({
    queryKey: ["bot-updates"],
    queryFn: async () => (await supabase.from("bot_updates").select("*").order("created_at", { ascending: false }).limit(50)).data ?? [],
  });
  return (
    <AppShell>
      <div className="grid grid-cols-[auto_minmax(0,1fr)] items-center gap-3 border-b border-border px-4 py-5">
        <img src={LOGO_URL} alt="" className="size-12 rounded-xl" />
        <div className="min-w-0">
          <h1 className="flex items-center gap-2 font-display text-xl font-bold"><Bot className="size-5 text-primary" /> Bot TsuGWeb</h1>
          <p className="text-sm text-muted-foreground">@bottsugweb · Tutoriales, avisos de comunidad y próximas novedades.</p>
          <p className="text-xs text-muted-foreground">El bot no tiene acceso a TsuG verify: solo Brennanxz gestiona solicitudes e insignias.</p>
        </div>
      </div>
      <div className="space-y-4 p-4">
        {isBrennan && <PublishForm />}
        {updates.data?.map((u) => (
          <article key={u.id} className="overflow-hidden rounded-2xl border border-border bg-card">
            {u.media_url && (u.media_type === "video" ? (
              <video src={u.media_url} controls playsInline className="aspect-video w-full bg-black" />
            ) : <img src={u.media_url} alt="" className="aspect-video w-full object-cover" loading="lazy" />)}
            <div className="p-4">
              <p className="text-xs font-semibold uppercase text-accent">{KIND[u.kind as keyof typeof KIND] ?? u.kind} · {timeAgo(u.created_at)}</p>
              <h2 className="mt-1 text-lg font-bold">{u.title}</h2>
              <p className="mt-2 whitespace-pre-wrap text-sm text-muted-foreground">{u.body}</p>
            </div>
          </article>
        ))}
      </div>
    </AppShell>
  );
}
