import { useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useMutation } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { Loader2, Sparkles } from "lucide-react";
import { AppShell } from "@/components/tsug/AppShell";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { useAuth } from "@/hooks/use-auth";
import { QUICK_PROMPTS, RECOMMEND_KINDS, RECOMMEND_LABELS, type RecommendKind } from "@/lib/community";
import { recommend } from "@/lib/community.functions";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/ia")({
  head: () => ({
    meta: [
      { title: "IA Recomendadora TsuGWeb" },
      { name: "description", content: "Recomendaciones de anime, manga, cosplay y estilos VTuber con IA." },
      { property: "og:title", content: "IA Recomendadora TsuGWeb" },
      { property: "og:description", content: "Descubre anime, manga, cosplay y estilos VTuber." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Recommender,
});

function Recommender() {
  const { user } = useAuth();
  const [kind, setKind] = useState<RecommendKind>("anime");
  const [prompt, setPrompt] = useState("");
  const ask = useServerFn(recommend);
  const m = useMutation({ mutationFn: (p: string) => ask({ data: { kind, prompt: p } }) });
  const run = (p: string) => { setPrompt(p); m.mutate(p); };
  return (
    <AppShell>
      <div className="border-b border-border px-4 py-5">
        <h1 className="flex items-center gap-2 font-display text-xl font-bold text-neon"><Sparkles className="size-5 text-primary" /> IA Recomendadora TsuGWeb</h1>
        <p className="mt-1 text-sm text-muted-foreground">Cuéntame tus gustos y te recomiendo algo otaku.</p>
      </div>
      <div className="space-y-4 p-4">
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
          {RECOMMEND_KINDS.map((k) => (
            <button key={k} onClick={() => { setKind(k); m.reset(); }} className={cn("rounded-xl border px-3 py-2 text-sm font-semibold", kind === k ? "border-primary bg-primary/15 text-primary" : "border-border text-muted-foreground")}>{RECOMMEND_LABELS[k]}</button>
          ))}
        </div>
        {!user ? (
          <p className="rounded-2xl border border-border bg-card p-4 text-sm"><Link to="/auth" className="font-semibold text-primary">Inicia sesión</Link> para pedir recomendaciones.</p>
        ) : (
          <>
            <div className="flex flex-wrap gap-2">
              {QUICK_PROMPTS[kind].map((q) => <button key={q} disabled={m.isPending} onClick={() => run(q)} className="rounded-full border border-accent/50 bg-accent/10 px-3 py-1.5 text-xs">{q}</button>)}
            </div>
            <form onSubmit={(e) => { e.preventDefault(); if (prompt.trim().length >= 3) m.mutate(prompt); }} className="space-y-2">
              <Textarea value={prompt} onChange={(e) => setPrompt(e.target.value)} maxLength={600} placeholder={`Describe lo que buscas en ${RECOMMEND_LABELS[kind].toLowerCase()}…`} aria-label="Tu petición" />
              <Button type="submit" disabled={m.isPending || prompt.trim().length < 3} className="rounded-full bg-neon text-primary-foreground">
                {m.isPending ? <><Loader2 className="size-4 animate-spin" /> Pensando…</> : "Recomendar"}
              </Button>
            </form>
            {m.data && (m.data.ok ? (
              <article className="whitespace-pre-wrap rounded-2xl border border-primary/40 bg-card p-4 leading-relaxed">{m.data.text}</article>
            ) : <p role="alert" className="rounded-xl border border-destructive/50 bg-destructive/10 p-3 text-sm text-destructive">{m.data.error}</p>)}
            {m.isError && <p role="alert" className="text-sm text-destructive">No se pudo conectar. Inténtalo de nuevo.</p>}
          </>
        )}
      </div>
    </AppShell>
  );
}
