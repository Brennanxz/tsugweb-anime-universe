import { useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/use-auth";
import { LEGAL_REQUIRED_ERROR, LegalLink } from "./Legal";

const key = (uid: string) => `tsug_legal_accepted_${uid}`;
const readLocal = (uid: string) => {
  try { return typeof window !== "undefined" && localStorage.getItem(key(uid)) === "1"; } catch { return false; }
};

/** Accounts created without the sign-up checkbox (e.g. Google) must accept before continuing. */
export function LegalGate() {
  const { user, profile, refresh } = useAuth();
  const [ok, setOk] = useState(false);
  const [err, setErr] = useState(false);
  const [busy, setBusy] = useState(false);
  const [accepted, setAccepted] = useState(false);
  if (!user || !profile || profile.accepted_legal_at || accepted || readLocal(user.id)) return null;

  const accept = async () => {
    if (!ok) return setErr(true);
    setBusy(true);
    const { error } = await supabase.rpc("accept_legal");
    setBusy(false);
    if (error) return void toast.error("No se pudo guardar tu aceptación. Inténtalo de nuevo.");
    try { localStorage.setItem(key(user.id), "1"); } catch { /* ignore */ }
    setAccepted(true);
    refresh();
  };

  return (
    <div role="dialog" aria-modal="true" aria-labelledby="legal-gate-title" className="fixed inset-0 z-[1000] flex items-center justify-center bg-black/80 p-4">
      <div className="flex max-h-[calc(100dvh-2rem)] w-full max-w-md flex-col overflow-hidden rounded-2xl border border-border bg-background shadow-neon">
        <div className="flex-1 space-y-4 overflow-y-auto p-5">
          <h2 id="legal-gate-title" className="font-display text-xl font-bold">Antes de continuar</h2>
          <p className="text-sm text-muted-foreground">Para usar TsuGWeb necesitas aceptar nuestros documentos legales.</p>
          <div className="flex items-start gap-2">
            <Checkbox id="gate-legal" checked={ok} onCheckedChange={(v) => { setOk(v === true); setErr(false); }} className="mt-0.5 shrink-0" />
            <label htmlFor="gate-legal" className="text-sm text-muted-foreground">
              He leído y acepto los <LegalLink kind="terms">Términos y Condiciones</LegalLink> y la <LegalLink kind="privacy">Política de Privacidad</LegalLink>.
            </label>
          </div>
          {err && <p role="alert" className="text-sm text-destructive">{LEGAL_REQUIRED_ERROR.replace("para crear tu cuenta", "para continuar")}</p>}
        </div>
        <div className="relative z-10 shrink-0 border-t border-border bg-background p-4">
          <Button onClick={accept} disabled={busy || !ok} className="h-12 w-full rounded-full bg-neon text-base font-bold text-primary-foreground shadow-neon disabled:opacity-50">
            {busy ? "Guardando..." : "Aceptar y continuar"}
          </Button>
        </div>
      </div>
    </div>
  );
}
