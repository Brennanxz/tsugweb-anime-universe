import { useState } from "react";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { supabase } from "@/integrations/supabase/client";

export const Route = createFileRoute("/reset-password")({
  head: () => ({
    meta: [
      { title: "Nueva contraseña — TsuGWeb" },
      { name: "description", content: "Restablece tu contraseña de TsuGWeb." },
      { property: "og:title", content: "Nueva contraseña — TsuGWeb" },
      { property: "og:description", content: "Restablece tu contraseña de TsuGWeb." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: Reset,
});

function Reset() {
  const [pw, setPw] = useState("");
  const navigate = useNavigate();
  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    const { error } = await supabase.auth.updateUser({ password: pw });
    if (error) return void toast.error(error.message);
    toast.success("Contraseña actualizada");
    navigate({ to: "/" });
  };
  return (
    <form onSubmit={save} className="mx-auto mt-24 max-w-sm space-y-4 p-6">
      <h1 className="font-display text-2xl font-bold">Nueva contraseña</h1>
      <Input type="password" minLength={6} value={pw} onChange={(e) => setPw(e.target.value)} aria-label="Nueva contraseña" required />
      <Button type="submit" className="w-full rounded-full bg-neon text-primary-foreground">Guardar</Button>
    </form>
  );
}
