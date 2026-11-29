import { useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { z } from "zod";
import { toast } from "sonner";
import { AppShell } from "@/components/tsug/AppShell";
import { VerifiedBadge } from "@/components/tsug/bits";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/use-auth";

export const Route = createFileRoute("/_authenticated/verificacion")({
  head: () => ({
    meta: [
      { title: "Solicitar TsuG verify — TsuGWeb" },
      { name: "description", content: "Solicita el sello TsuG verify para creadores e influencers otaku." },
      { property: "og:title", content: "Solicitar TsuG verify" },
      { property: "og:description", content: "Solicita el sello TsuG verify en TsuGWeb." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: VerifyForm,
});

const schema = z.object({
  stage_name: z.string().trim().min(1, "Escribe tu nombre o nombre artístico.").max(80),
  platform: z.string().trim().min(1, "Indica tu red social principal.").max(80),
  proof: z.string().trim().min(5, "Agrega enlaces o notas que demuestren tu estatus de creador/influencer.").max(1500),
  will_promote: z.enum(["si", "no"], { message: "Responde si ayudarás a promocionar TsuGWeb." }),
  promotion_details: z.string().trim().max(1000),
});

function VerifyForm() {
  const { profile } = useAuth();
  const qc = useQueryClient();
  const [f, setF] = useState({ stage_name: "", platform: "", proof: "", will_promote: "", promotion_details: "" });
  const [err, setErr] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const mine = useQuery({
    queryKey: ["my-verify", profile?.id],
    enabled: !!profile,
    queryFn: async () => {
      const { data } = await supabase.from("verify_requests").select("id, status, created_at").eq("profile_id", profile!.id).order("created_at", { ascending: false }).limit(1);
      return data?.[0] ?? null;
    },
  });
  if (!profile) return <AppShell><p className="p-6 text-muted-foreground">Cargando…</p></AppShell>;

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    const r = schema.safeParse(f);
    if (!r.success) return setErr(r.error.issues[0]?.message ?? "Revisa el formulario.");
    if (r.data.will_promote === "si" && r.data.promotion_details.length < 5) return setErr("Cuéntanos cómo promocionarás TsuGWeb.");
    setErr(null);
    setBusy(true);
    const { error } = await supabase.from("verify_requests").insert({
      profile_id: profile.id,
      stage_name: r.data.stage_name,
      platform: r.data.platform,
      proof: r.data.proof,
      will_promote: r.data.will_promote === "si",
      promotion_details: r.data.promotion_details,
    });
    setBusy(false);
    if (error) return void toast.error("No se pudo enviar la solicitud");
    toast.success("Solicitud enviada ✨");
    qc.invalidateQueries({ queryKey: ["my-verify"] });
  };

  const status = mine.data?.status;
  return (
    <AppShell>
      <div className="border-b border-border p-5">
        <h1 className="flex items-center gap-2 font-display text-2xl font-bold">Solicitar TsuG verify <VerifiedBadge className="size-6" /></h1>
        <p className="mt-1 text-sm text-muted-foreground">Para creadores, artistas, cosplayers, VTubers e influencers de la cultura otaku.</p>
      </div>
      {profile.tsug_verified ? (
        <p className="m-5 rounded-xl border border-primary/40 bg-primary/10 p-4">¡Ya tienes el sello TsuG verify! 🎉</p>
      ) : status === "pending" ? (
        <p className="m-5 rounded-xl border border-border bg-card p-4">Tu solicitud está en revisión. Te avisaremos cuando el equipo la evalúe.</p>
      ) : (
        <form onSubmit={submit} className="space-y-5 p-5">
          {status === "rejected" && <p className="rounded-xl border border-border bg-card p-3 text-sm text-muted-foreground">Tu solicitud anterior no fue aprobada. Puedes enviar una nueva.</p>}
          <div><Label htmlFor="sn">Nombre / nombre artístico</Label><Input id="sn" maxLength={80} value={f.stage_name} onChange={(e) => setF({ ...f, stage_name: e.target.value })} /></div>
          <div><Label htmlFor="pl">Red social principal</Label><Input id="pl" maxLength={80} placeholder="TikTok, YouTube, Instagram, Twitch…" value={f.platform} onChange={(e) => setF({ ...f, platform: e.target.value })} /></div>
          <div><Label htmlFor="pr">Pruebas de tu estatus de creador/influencer</Label><Textarea id="pr" maxLength={1500} rows={4} placeholder="Enlaces a tus perfiles, número de seguidores, colaboraciones…" value={f.proof} onChange={(e) => setF({ ...f, proof: e.target.value })} /></div>
          <fieldset className="rounded-2xl border border-accent/50 bg-accent/10 p-4">
            <legend className="px-1 font-semibold">¿Ayudarás a promocionar TsuGWeb en tus redes sociales? *</legend>
            <RadioGroup value={f.will_promote} onValueChange={(v) => setF({ ...f, will_promote: v })} className="mt-2 flex gap-6">
              <div className="flex items-center gap-2"><RadioGroupItem value="si" id="p-si" /><Label htmlFor="p-si">Sí</Label></div>
              <div className="flex items-center gap-2"><RadioGroupItem value="no" id="p-no" /><Label htmlFor="p-no">No</Label></div>
            </RadioGroup>
            <Label htmlFor="pd" className="mt-4 block">Detalles de promoción</Label>
            <Textarea id="pd" maxLength={1000} rows={3} className="mt-1" placeholder="¿Cómo y dónde promocionarías TsuGWeb?" value={f.promotion_details} onChange={(e) => setF({ ...f, promotion_details: e.target.value })} />
          </fieldset>
          {err && <p role="alert" className="rounded-xl border border-destructive/50 bg-destructive/10 p-3 text-sm text-destructive">{err}</p>}
          <Button type="submit" disabled={busy} className="rounded-full bg-neon px-6 font-bold text-primary-foreground shadow-neon">Enviar solicitud</Button>
        </form>
      )}
    </AppShell>
  );
}
