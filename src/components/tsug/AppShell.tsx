import { useState, type ReactNode } from "react";
import { Link, useNavigate } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { BadgeCheck, Bot, Home, LogIn, LogOut, MessageCircle, PenSquare, Search, Settings, Shield, Sparkles, User } from "lucide-react";
import { LegalGate } from "./LegalGate";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/use-auth";
import { LOGO_URL } from "@/lib/assets";
import { trendingQuery, verifiedCreatorsQuery } from "@/lib/social";
import { Avatar, VerifiedBadge } from "./bits";
import { Composer } from "./Composer";
import { FollowButton } from "./FollowButton";

function Brand() {
  return (
    <Link to="/" className="flex items-center gap-2 px-3 py-2">
      <img src={LOGO_URL} alt="TsuGWeb" className="size-9 rounded-lg" />
      <span className="hidden font-display text-xl font-bold text-neon xl:inline">TsuGWeb</span>
    </Link>
  );
}

const navCls = "flex items-center gap-4 rounded-full px-3 py-3 text-lg transition-colors hover:bg-card [&.active]:font-bold [&.active]:text-primary";
function NavInner({ icon: Icon, label }: { icon: typeof Home; label: string }) {
  return (
    <>
      <Icon className="size-6 shrink-0" />
      <span className="hidden xl:inline">{label}</span>
    </>
  );
}

function SearchBox() {
  const [q, setQ] = useState("");
  const navigate = useNavigate();
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        navigate({ to: "/buscar", search: { q } });
      }}
      className="flex items-center gap-2 rounded-full border border-border bg-card px-4 py-2.5 focus-within:border-primary"
    >
      <Search className="size-4 text-muted-foreground" />
      <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Buscar usuarios, posts, #tags" aria-label="Buscar" className="w-full bg-transparent text-sm outline-hidden" />
    </form>
  );
}

function RightSidebar() {
  const trending = useQuery(trendingQuery());
  const creators = useQuery(verifiedCreatorsQuery());
  return (
    <aside className="sticky top-0 hidden h-dvh w-[340px] shrink-0 flex-col gap-4 overflow-y-auto py-3 pl-6 lg:flex">
      <SearchBox />
      <section className="rounded-2xl border border-border bg-card p-4">
        <h2 className="mb-3 font-display text-lg font-bold">Tendencias otaku</h2>
        {(trending.data ?? []).map(([tag, n]) => (
          <Link key={tag} to="/buscar" search={{ q: tag }} className="block rounded-lg px-2 py-2 hover:bg-secondary">
            <p className="font-semibold text-primary">{tag}</p>
            <p className="text-xs text-muted-foreground">{n} {n === 1 ? "publicación" : "publicaciones"}</p>
          </Link>
        ))}
        {trending.data?.length === 0 && <p className="text-sm text-muted-foreground">Usa #hashtags para crear tendencias.</p>}
      </section>
      <section className="rounded-2xl border border-border bg-card p-4">
        <h2 className="mb-3 font-display text-lg font-bold">Creadores verificados</h2>
        {(creators.data ?? []).map((c) => (
          <div key={c.id} className="grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-3 py-2">
            <Avatar src={c.avatar_url} name={c.display_name} />
            <Link to="/u/$handle" params={{ handle: c.handle }} className="min-w-0">
              <p className="flex items-center gap-1 truncate font-semibold">{c.display_name} <VerifiedBadge badge={c.verification_badge} /></p>
              <p className="truncate text-sm text-muted-foreground">@{c.handle}</p>
            </Link>
            <FollowButton profileId={c.id} />
          </div>
        ))}
      </section>
      <p className="flex gap-3 px-2 text-xs text-muted-foreground">
        <Link to="/terminos" className="hover:underline">Términos</Link>
        <Link to="/privacidad" className="hover:underline">Privacidad</Link>
      </p>
      <p className="px-2 text-xs text-muted-foreground">© TsuGWeb · Anime Culture Network — Your Anime Universe</p>
    </aside>
  );
}

export function AppShell({ children, wide }: { children: ReactNode; wide?: boolean }) {
  const { user, profile, isAdmin } = useAuth();
  const [composeOpen, setComposeOpen] = useState(false);
  const qc = useQueryClient();
  const navigate = useNavigate();
  const signOut = async () => {
    await supabase.auth.signOut();
    qc.removeQueries({ queryKey: ["me"] });
    navigate({ to: "/" });
  };
  return (
    <div className="mx-auto flex min-h-dvh max-w-[1280px] justify-center">
      <header className="sticky top-0 hidden h-dvh w-20 shrink-0 flex-col justify-between overflow-y-auto py-3 pr-2 sm:flex xl:w-64">
        <div className="flex flex-col gap-1">
          <Brand />
          <Link to="/" activeOptions={{ exact: true }} className={navCls}><NavInner icon={Home} label="Inicio" /></Link>
          <Link to="/buscar" className={navCls}><NavInner icon={Search} label="Explorar" /></Link>
          <Link to={user ? "/mensajes" : "/auth"} className={navCls} title={user ? "Mensajes" : "Inicia sesión para usar Mensajes"}><NavInner icon={MessageCircle} label={user ? "Mensajes" : "Mensajes (inicia sesión)"} /></Link>
          <Link to="/ia" className={navCls} aria-label="IA Recomendadora TsuGWeb" title="IA Recomendadora TsuGWeb"><NavInner icon={Sparkles} label="IA Recomendadora" /></Link>
          <Link to="/bot" className={navCls} aria-label="Bot TsuGWeb" title="Bot TsuGWeb"><NavInner icon={Bot} label="Bot TsuGWeb" /></Link>
          <Link to="/ajustes" className={navCls} aria-label="Ajustes" title="Ajustes"><NavInner icon={Settings} label="Ajustes" /></Link>
          {profile && <Link to="/u/$handle" params={{ handle: profile.handle }} className={navCls}><NavInner icon={User} label="Perfil" /></Link>}
          {user && <Link to="/verificacion" className={navCls}><NavInner icon={BadgeCheck} label="TsuG verify" /></Link>}
          {isAdmin && <Link to="/admin" className={navCls}><NavInner icon={Shield} label="Panel Admin" /></Link>}
          {user ? (
            <Button onClick={() => setComposeOpen(true)} className="mt-3 h-12 rounded-full bg-neon text-base font-bold text-primary-foreground shadow-neon hover:opacity-90">
              <PenSquare className="size-5 xl:hidden" />
              <span className="hidden xl:inline">Publicar</span>
            </Button>
          ) : (
            <Button asChild className="mt-3 h-12 rounded-full bg-neon text-base font-bold text-primary-foreground shadow-neon">
              <Link to="/auth"><LogIn className="size-5 xl:hidden" /><span className="hidden xl:inline">Únete / Entrar</span></Link>
            </Button>
          )}
        </div>
        {profile && (
          <div className="flex items-center gap-2 rounded-full p-2">
            <Avatar src={profile.avatar_url} name={profile.display_name} />
            <div className="hidden min-w-0 flex-1 xl:block">
              <p className="flex items-center gap-1 truncate font-semibold">{profile.display_name}{profile.tsug_verified && <VerifiedBadge badge={profile.verification_badge} />}</p>
              <p className="truncate text-sm text-muted-foreground">@{profile.handle}</p>
            </div>
            <button onClick={signOut} aria-label="Cerrar sesión" className="rounded-full p-2 text-muted-foreground hover:text-foreground">
              <LogOut className="size-5" />
            </button>
          </div>
        )}
      </header>

      <main className={wide ? "min-w-0 flex-1 border-x border-border pb-20 sm:pb-0" : "min-w-0 w-full max-w-[600px] flex-1 border-x border-border pb-20 sm:pb-0"}>
        {children}
      </main>

      <RightSidebar />

      <nav className="fixed inset-x-0 bottom-0 z-40 flex items-center justify-around border-t border-border bg-background/95 py-2 backdrop-blur sm:hidden">
        <Link to="/" activeOptions={{ exact: true }} className="p-2 [&.active]:text-primary" aria-label="Inicio"><Home className="size-6" /></Link>
        <Link to="/buscar" className="p-2 [&.active]:text-primary" aria-label="Explorar"><Search className="size-6" /></Link>
        {user ? (
          <button onClick={() => setComposeOpen(true)} className="grid size-11 place-items-center rounded-full bg-neon text-primary-foreground shadow-neon" aria-label="Publicar"><PenSquare className="size-5" /></button>
        ) : (
          <Link to="/auth" className="grid size-11 place-items-center rounded-full bg-neon text-primary-foreground" aria-label="Entrar"><LogIn className="size-5" /></Link>
        )}
        <Link to={user ? "/mensajes" : "/auth"} className="p-2 [&.active]:text-primary" aria-label={user ? "Mensajes" : "Mensajes: inicia sesión"}><MessageCircle className="size-6" /></Link>
        <Link to="/ia" className="p-2 [&.active]:text-primary" aria-label="IA Recomendadora TsuGWeb" title="IA Recomendadora TsuGWeb"><Sparkles className="size-5" /></Link>
        <Link to="/bot" className="p-2 [&.active]:text-primary" aria-label="Bot TsuGWeb" title="Bot TsuGWeb"><Bot className="size-5" /></Link>
        <Link to="/ajustes" className="p-2 [&.active]:text-primary" aria-label="Ajustes" title="Ajustes"><Settings className="size-5" /></Link>
        {isAdmin && <Link to="/admin" className="p-2 [&.active]:text-primary" aria-label="Panel Admin"><Shield className="size-6" /></Link>}
        {profile && <Link to="/u/$handle" params={{ handle: profile.handle }} className="p-1" aria-label="Perfil"><Avatar src={profile.avatar_url} name={profile.display_name} className="size-8" /></Link>}
      </nav>

      <LegalGate />
      <Dialog open={composeOpen} onOpenChange={setComposeOpen}>
        <DialogContent className="max-w-xl border-border bg-background p-0">
          <DialogTitle className="px-4 pt-4 font-display">Nueva publicación</DialogTitle>
          <Composer onDone={() => setComposeOpen(false)} />
        </DialogContent>
      </Dialog>
    </div>
  );
}

export function MobileBrandBar() {
  return (
    <div className="flex items-center justify-center border-b border-border py-2 sm:hidden">
      <img src={LOGO_URL} alt="TsuGWeb" className="size-8 rounded-lg" />
    </div>
  );
}
