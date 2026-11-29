import { useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/use-auth";
import { LEGAL_REQUIRED_ERROR, LegalLink } from "./Legal";

/** Accounts created without the sign-up checkbox (e.g. Google) must accept before continuing. */
export function LegalGate() {
  const { profile, refresh } = useAuth();
  const [ok, setOk] = useState(false);
  const [err, setErr] = useState(false);
  const [busy, setBusy] = useState(false);
  if (!profile || profile.accepted_legal_at) return null;
  const accept = async () => {
    if (!ok) return setErr(true);
    setBusy(true);
    const { error } = await supabase.rpc("accept_legal");
    setBusy(false);
    if (error) return void toast.error("No se pudo guardar tu aceptación");
    refresh();
  };
  return (
    <Dialog open>
      <DialogContent className="border-border bg-background [&>button]:hidden" onInteractOutside={(e) => e.preventDefault()} onEscapeKeyDown={(e) => e.preventDefault()}>
        <DialogTitle className="font-display">Antes de continuar</DialogTitle>
        <p className="text-sm text-muted-foreground">Para usar TsuGWeb necesitas aceptar nuestros documentos legales.</p>
        <div className="flex items-start gap-2">
          <Checkbox id="gate-legal" checked={ok} onCheckedChange={(v) => { setOk(v === true); setErr(false); }} className="mt-0.5" />
          <label htmlFor="gate-legal" className="text-sm text-muted-foreground">
            He leído y acepto los <LegalLink kind="terms">Términos y Condiciones</LegalLink> y la <LegalLink kind="privacy">Política de Privacidad</LegalLink>.
          </label>
        </div>
        {err && <p role="alert" className="text-sm text-destructive">{LEGAL_REQUIRED_ERROR.replace("para crear tu cuenta", "para continuar")}</p>}
        <Button onClick={accept} disabled={busy} className="rounded-full bg-neon font-bold text-primary-foreground">Aceptar y continuar</Button>
      </DialogContent>
    </Dialog>
  );
}
