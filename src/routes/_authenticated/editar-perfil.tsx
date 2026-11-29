import { useEffect, useState } from "react";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { AppShell } from "@/components/tsug/AppShell";
import { Avatar } from "@/components/tsug/bits";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/use-auth";
import { COVER_URL } from "@/lib/assets";
import { uploadMedia } from "@/lib/social";

export const Route = createFileRoute("/_authenticated/editar-perfil")({
  head: () => ({
    meta: [
      { title: "Editar perfil — TsuGWeb" },
      { name: "description", content: "Edita tu perfil otaku." },
      { property: "og:title", content: "Editar perfil — TsuGWeb" },
      { property: "og:description", content: "Edita tu perfil otaku." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: EditProfile,
});

function EditProfile() {
  const { user, profile, refresh } = useAuth();
  const [f, setF] = useState({ display_name: "", handle: "", bio: "", tags: "", avatar_url: "", banner_url: "" });
  const [busy, setBusy] = useState(false);
  const navigate = useNavigate();
  const qc = useQueryClient();
  useEffect(() => {
    if (profile)
      setF({
        display_name: profile.display_name,
        handle: profile.handle,
        bio: profile.bio,
        tags: profile.otaku_tags.join(", "),
        avatar_url: profile.avatar_url ?? "",
        banner_url: profile.banner_url ?? "",
      });
  }, [profile]);
  if (!profile || !user) return <AppShell><p className="p-6 text-muted-foreground">Cargando…</p></AppShell>;

  const upload = async (key: "avatar_url" | "banner_url", file: File | undefined) => {
    if (!file) return;
    try {
      const url = await uploadMedia(user.id, file);
      setF((x) => ({ ...x, [key]: url }));
    } catch {
      toast.error("No se pudo subir la imagen");
    }
  };
  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    const handle = f.handle.toLowerCase().trim();
    if (!/^[a-z0-9_]{3,20}$/.test(handle)) return void toast.error("El @usuario debe tener 3-20 caracteres: letras, números o _.");
    setBusy(true);
    // Only the signed-in user's own row can be updated (enforced by the database).
    const { error } = await supabase
      .from("profiles")
      .update({
        display_name: f.display_name.slice(0, 50),
        handle,
        bio: f.bio.slice(0, 300),
        otaku_tags: f.tags.split(",").map((t) => t.trim().replace(/^#/, "")).filter(Boolean).slice(0, 10),
        avatar_url: f.avatar_url || null,
        banner_url: f.banner_url || null,
      })
      .eq("id", profile.id)
      .eq("user_id", user.id);
    setBusy(false);
    if (error) return void toast.error(error.code === "23505" ? "Ese @usuario ya está en uso." : "No se pudo guardar.");
    toast.success("Perfil actualizado");
    refresh();
    qc.invalidateQueries({ queryKey: ["profile"] });
    navigate({ to: "/u/$handle", params: { handle } });
  };
  return (
    <AppShell>
      <h1 className="border-b border-border px-4 py-4 font-display text-lg font-bold">Editar perfil</h1>
      <form onSubmit={save} className="space-y-5 p-4">
        <div>
          <Label>Banner</Label>
          <img src={f.banner_url || COVER_URL} alt="" className="mt-1 aspect-[3/1] w-full rounded-xl object-cover" />
          <Input type="file" accept="image/*" className="mt-2" aria-label="Subir banner" onChange={(e) => upload("banner_url", e.target.files?.[0])} />
        </div>
        <div className="flex items-center gap-4">
          <Avatar src={f.avatar_url} name={f.display_name || "?"} className="size-20" />
          <Input type="file" accept="image/*" aria-label="Subir avatar" onChange={(e) => upload("avatar_url", e.target.files?.[0])} />
        </div>
        <div><Label htmlFor="dn">Nombre</Label><Input id="dn" value={f.display_name} maxLength={50} onChange={(e) => setF({ ...f, display_name: e.target.value })} /></div>
        <div><Label htmlFor="hd">@usuario</Label><Input id="hd" value={f.handle} maxLength={20} onChange={(e) => setF({ ...f, handle: e.target.value })} /></div>
        <div><Label htmlFor="bio">Bio</Label><Textarea id="bio" value={f.bio} maxLength={300} onChange={(e) => setF({ ...f, bio: e.target.value })} /></div>
        <div><Label htmlFor="tags">Tags otaku (separados por coma)</Label><Input id="tags" value={f.tags} placeholder="Shonen, Cosplay, Genshin" onChange={(e) => setF({ ...f, tags: e.target.value })} /></div>
        <Button type="submit" disabled={busy} className="rounded-full bg-neon px-6 font-bold text-primary-foreground">Guardar cambios</Button>
      </form>
    </AppShell>
  );
}
