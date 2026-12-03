import { useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { AppShell } from "@/components/tsug/AppShell";
import { timeAgo } from "@/components/tsug/bits";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/use-auth";
import { FEEDBACK_KINDS, FEEDBACK_STATUS } from "@/lib/community";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/_authenticated/comentarios")({
  head: () => ({
    meta: [
      { title: "Comentarios sobre la app — TsuGWeb" },
      { name: "description", content: "Envía sugerencias, errores y comentarios sobre TsuGWeb." },
      { property: "og:title", content: "Comentarios sobre la app — TsuGWeb" },
      { property: "og:description", content: "Ayúdanos a mejorar TsuGWeb." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Feedback,
});

function Feedback() {
  const { profile } = useAuth();
  const qc = useQueryClient();
  const [kind, setKind] = useState<keyof typeof FEEDBACK_KINDS>("suggestion");
  const [subject, setSubject] = useState("");
  const [body, setBody] = useState("");
  const mine = useQuery({
    queryKey: ["my-feedback", profile?.id],
    enabled: !!profile,
    queryFn: async () => (await supabase.from("app_feedback").select("*").eq("profile_id", profile!.id).order("created_at", { ascending: false })).data ?? [],
  });
  const m = useMutation({
    mutationFn: async () => {
      const { error } = await supabase.from("app_feedback").insert({ profile_id: profile!.id, kind, subject: subject.trim(), body: body.trim() });
      if (error) throw error;
    },
    onSuccess: () => { setSubject(""); setBody(""); toast.success("¡Gracias! Recibimos tu comentario."); qc.invalidateQueries({ queryKey: ["my-feedback"] }); },
    onError: () => toast.error("No se pudo enviar."),
  });
  const valid = subject.trim().length >= 3 && body.trim().length >= 10;
  return (
    <AppShell>
      <div className="border-b border-border px-4 py-5">
        <h1 className="font-display text-xl font-bold">Comentarios sobre la app</h1>
        <p className="text-sm text-muted-foreground">Envía sugerencias, reportes de errores o comentarios sobre TsuGWeb.</p>
      </div>
      <form onSubmit={(e) => { e.preventDefault(); if (valid) m.mutate(); }} className="space-y-3 p-4">
        <div className="grid grid-cols-3 gap-2">
          {Object.entries(FEEDBACK_KINDS).map(([k, v]) => (
            <button type="button" key={k} onClick={() => setKind(k as keyof typeof FEEDBACK_KINDS)} className={cn("rounded-xl border px-2 py-2 text-sm", kind === k ? "border-primary bg-primary/15 text-primary" : "border-border text-muted-foreground")}>{v}</button>
          ))}
        </div>
        <Input value={subject} onChange={(e) => setSubject(e.target.value)} maxLength={100} placeholder="Asunto" aria-label="Asunto" />
        <Textarea value={body} onChange={(e) => setBody(e.target.value)} maxLength={3000} rows={5} placeholder="Cuéntanos con detalle (mínimo 10 caracteres)" aria-label="Detalle" />
        <Button type="submit" disabled={!valid || m.isPending} className="rounded-full bg-neon text-primary-foreground">Enviar comentario</Button>
      </form>
      <section className="border-t border-border p-4">
        <h2 className="mb-3 font-semibold">Tus envíos</h2>
        {mine.data?.length === 0 && <p className="text-sm text-muted-foreground">Aún no enviaste comentarios.</p>}
        {mine.data?.map((f) => (
          <div key={f.id} className="mb-3 rounded-2xl border border-border bg-card p-3">
            <p className="text-xs text-muted-foreground">{FEEDBACK_KINDS[f.kind as keyof typeof FEEDBACK_KINDS]} · {timeAgo(f.created_at)} · <b className="text-primary">{FEEDBACK_STATUS[f.status as keyof typeof FEEDBACK_STATUS]}</b></p>
            <p className="font-semibold">{f.subject}</p>
            {f.admin_note && <p className="mt-2 rounded-lg bg-primary/10 p-2 text-sm">Respuesta del equipo: {f.admin_note}</p>}
          </div>
        ))}
      </section>
    </AppShell>
  );
}
