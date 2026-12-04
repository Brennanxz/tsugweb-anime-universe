import { createFileRoute, Link } from "@tanstack/react-router";
import { Bookmark, ChevronRight, FileText, ShieldCheck, User } from "lucide-react";
import { AppShell } from "@/components/tsug/AppShell";
import { useAuth } from "@/hooks/use-auth";

export const Route = createFileRoute("/ajustes")({
  head: () => ({
    meta: [
      { title: "Ajustes — TsuGWeb" },
      { name: "description", content: "Tus guardados, perfil, términos y privacidad en TsuGWeb." },
      { property: "og:title", content: "Ajustes — TsuGWeb" },
      { property: "og:description", content: "Gestiona tu perfil y accede a guardados y documentos legales de TsuGWeb." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Settings,
});

const optionClass = "flex min-h-16 items-center gap-3 border-b border-border px-4 py-3 hover:bg-card focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring";

function Settings() {
  const { user } = useAuth();
  return (
    <AppShell>
      <h1 className="border-b border-border px-4 py-4 font-display text-lg font-bold">Ajustes</h1>
      <section aria-labelledby="account-settings">
        <h2 id="account-settings" className="px-4 pb-2 pt-5 text-sm font-semibold text-muted-foreground">Cuenta</h2>
        <Link to={user ? "/guardados" : "/auth"} className={optionClass}>
          <Bookmark className="size-5 shrink-0 text-primary" />
          <span className="min-w-0 flex-1">Guardado{!user && <span className="mt-1 block text-sm text-muted-foreground">Inicia sesión para ver tus publicaciones guardadas</span>}</span>
          <ChevronRight className="size-4 shrink-0 text-muted-foreground" />
        </Link>
        {user && <Link to="/editar-perfil" className={optionClass}><User className="size-5 text-primary" /><span className="flex-1">Editar perfil</span><ChevronRight className="size-4 text-muted-foreground" /></Link>}
      </section>
      <section aria-labelledby="legal-settings">
        <h2 id="legal-settings" className="px-4 pb-2 pt-5 text-sm font-semibold text-muted-foreground">Legal y privacidad</h2>
        <Link to="/terminos" className={optionClass}><FileText className="size-5 text-primary" /><span className="flex-1">Términos y Condiciones</span><ChevronRight className="size-4 text-muted-foreground" /></Link>
        <Link to="/privacidad" className={optionClass}><ShieldCheck className="size-5 text-primary" /><span className="flex-1">Política de Privacidad</span><ChevronRight className="size-4 text-muted-foreground" /></Link>
      </section>
    </AppShell>
  );
}