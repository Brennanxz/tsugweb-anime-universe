import { useEffect, useState } from "react";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { supabase } from "@/integrations/supabase/client";
import { lovable } from "@/integrations/lovable/index";
import { COVER_URL, LOGO_URL, isOAuthAvailable } from "@/lib/assets";
import { Checkbox } from "@/components/ui/checkbox";
import { LEGAL_REQUIRED_ERROR, LegalLink } from "@/components/tsug/Legal";

export const Route = createFileRoute("/auth")({
  head: () => ({
    meta: [
      { title: "Entrar o registrarse — TsuGWeb" },
      { name: "description", content: "Únete a TsuGWeb, la red social otaku." },
      { property: "og:title", content: "Únete a TsuGWeb" },
      { property: "og:description", content: "Crea tu cuenta otaku en TsuGWeb." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: AuthPage,
});

function AuthPage() {
  const [mode, setMode] = useState<"login" | "signup" | "forgot">("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [name, setName] = useState("");
  const [handle, setHandle] = useState("");
  const [busy, setBusy] = useState(false);
  const [legal, setLegal] = useState(false);
  const [legalError, setLegalError] = useState(false);
  const [sent, setSent] = useState<string | null>(null);
  const navigate = useNavigate();
  const [oauth, setOauth] = useState(false);
  useEffect(() => { setOauth(isOAuthAvailable()); }, []);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    try {
      if (mode === "login") {
        const { error } = await supabase.auth.signInWithPassword({ email, password });
        if (error) throw error;
        navigate({ to: "/" });
      } else if (mode === "signup") {
        if (!legal) {
          setLegalError(true);
          throw new Error(LEGAL_REQUIRED_ERROR);
        }
        const h = handle.toLowerCase().replace(/[^a-z0-9_]/g, "");
        if (h.length < 3) throw new Error("El @usuario debe tener al menos 3 caracteres (letras, números o _).");
        const { error } = await supabase.auth.signUp({
          email,
          password,
          options: { emailRedirectTo: window.location.origin, data: { handle: h, display_name: name || h, accepted_legal: true } },
        });
        if (error) throw error;
        setSent("Revisa tu correo para confirmar tu cuenta ✉️");
      } else {
        const { error } = await supabase.auth.resetPasswordForEmail(email, { redirectTo: `${window.location.origin}/reset-password` });
        if (error) throw error;
        setSent("Te enviamos un enlace para restablecer tu contraseña.");
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Error";
      toast.error(msg.includes("Invalid login") ? "Correo o contraseña incorrectos" : msg);
    } finally {
      setBusy(false);
    }
  };

  const google = async () => {
    if (mode === "signup" && !legal) {
      setLegalError(true);
      toast.error(LEGAL_REQUIRED_ERROR);
      return;
    }
    const r = await lovable.auth.signInWithOAuth("google", { redirect_uri: window.location.origin });
    if (r.error) toast.error("No se pudo iniciar con Google");
    else if (!r.redirected) navigate({ to: "/" });
  };

  return (
    <div className="grid min-h-dvh lg:grid-cols-2">
      <div className="relative hidden lg:block">
        <img src={COVER_URL} alt="TsuGWeb — Anime Culture Network" className="absolute inset-0 h-full w-full object-cover" />
      </div>
      <div className="flex items-center justify-center p-6">
        <div className="w-full max-w-sm">
          <img src={LOGO_URL} alt="TsuGWeb" className="mb-6 size-14 rounded-xl shadow-neon" />
          <h1 className="font-display text-3xl font-bold">
            {mode === "login" ? "Entra a tu universo" : mode === "signup" ? "Únete a TsuGWeb" : "Recuperar contraseña"}
          </h1>
          <p className="mt-1 text-muted-foreground">Anime Culture Network — Your Anime Universe</p>
          {sent ? (
            <p className="mt-6 rounded-xl border border-primary/40 bg-primary/10 p-4 text-sm">{sent}</p>
          ) : (
            <form onSubmit={submit} className="mt-6 space-y-4">
              {mode === "signup" && (
                <>
                  <div><Label htmlFor="name">Nombre</Label><Input id="name" value={name} onChange={(e) => setName(e.target.value)} required /></div>
                  <div><Label htmlFor="handle">@usuario</Label><Input id="handle" value={handle} onChange={(e) => setHandle(e.target.value)} placeholder="tu_usuario" required /></div>
                </>
              )}
              <div><Label htmlFor="email">Correo</Label><Input id="email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} required /></div>
              {mode !== "forgot" && (
                <div><Label htmlFor="password">Contraseña</Label><Input id="password" type="password" minLength={6} value={password} onChange={(e) => setPassword(e.target.value)} required /></div>
              )}
              {mode === "signup" && (
                <div>
                  <div className="flex items-start gap-2">
                    <Checkbox id="legal" checked={legal} onCheckedChange={(v) => { setLegal(v === true); setLegalError(false); }} className="mt-0.5" aria-invalid={legalError} />
                    <label htmlFor="legal" className="text-sm text-muted-foreground">
                      He leído y acepto los <LegalLink kind="terms">Términos y Condiciones</LegalLink> y la <LegalLink kind="privacy">Política de Privacidad</LegalLink>.
                    </label>
                  </div>
                  {legalError && <p role="alert" className="mt-2 text-sm text-destructive">{LEGAL_REQUIRED_ERROR}</p>}
                </div>
              )}
              <Button type="submit" disabled={busy} className="h-11 w-full rounded-full bg-neon font-bold text-primary-foreground shadow-neon">
                {mode === "login" ? "Entrar" : mode === "signup" ? "Crear cuenta" : "Enviar enlace"}
              </Button>
              {mode !== "forgot" && oauth && (
                <Button type="button" onClick={google} className="h-11 w-full rounded-full border border-[#8E918F] bg-[#131314] text-[#E3E3E3] hover:bg-[#131314]/90">
                  <svg aria-hidden="true" className="size-[18px]" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><path fill="#4285F4" d="M23.49 12.27c0-.79-.07-1.54-.19-2.27H12v4.51h6.47c-.29 1.48-1.14 2.73-2.4 3.58v3h3.86c2.26-2.09 3.56-5.17 3.56-8.82z"/><path fill="#34A853" d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.86-3c-1.08.72-2.45 1.16-4.07 1.16-3.13 0-5.78-2.11-6.73-4.96H1.29v3.09C3.26 21.3 7.31 24 12 24z"/><path fill="#FBBC05" d="M5.27 14.29c-.25-.72-.38-1.49-.38-2.29s.14-1.57.38-2.29V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.98-3.09z"/><path fill="#EA4335" d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.98 3.09c.95-2.85 3.6-4.96 6.73-4.96z"/></svg>
                  Continue with Google
                </Button>
              )}
            </form>
          )}
          <div className="mt-6 space-y-2 text-sm text-muted-foreground">
            {mode === "login" && (
              <>
                <p>¿No tienes cuenta? <button className="text-primary" onClick={() => { setMode("signup"); setSent(null); }}>Regístrate</button></p>
                <p><button className="text-primary" onClick={() => { setMode("forgot"); setSent(null); }}>¿Olvidaste tu contraseña?</button></p>
              </>
            )}
            {mode !== "login" && <p>¿Ya tienes cuenta? <button className="text-primary" onClick={() => { setMode("login"); setSent(null); }}>Entrar</button></p>}
          </div>
        </div>
      </div>
    </div>
  );
}
