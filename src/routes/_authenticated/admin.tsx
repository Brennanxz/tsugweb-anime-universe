import { useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { Megaphone, Star } from "lucide-react";
import { toast } from "sonner";
import { AppShell } from "@/components/tsug/AppShell";
import { Avatar, VerifiedBadge, timeAgo } from "@/components/tsug/bits";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useAuth } from "@/hooks/use-auth";
import { BADGE_LABELS, BADGE_OPTIONS } from "@/lib/badges";
import { adminDecideRequest, adminListProfiles, adminListRequests, adminSetVerified } from "@/lib/posts.functions";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/_authenticated/admin")({
  head: () => ({
    meta: [
      { title: "Panel Admin — TsuGWeb" },
      { name: "description", content: "Administración de TsuGWeb." },
      { property: "og:title", content: "Panel Admin — TsuGWeb" },
      { property: "og:description", content: "Administración de TsuGWeb." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: Admin,
});

type Badge = (typeof BADGE_OPTIONS)[number];

function BadgeSelect({ value, onChange, label }: { value: string; onChange: (v: Badge) => void; label: string }) {
  return (
    <Select value={value} onValueChange={(v) => onChange(v as Badge)}>
      <SelectTrigger className="h-8 w-32" aria-label={label}><SelectValue /></SelectTrigger>
      <SelectContent>
        {BADGE_OPTIONS.map((b) => <SelectItem key={b} value={b}>{BADGE_LABELS[b]}</SelectItem>)}
      </SelectContent>
    </Select>
  );
}

type Req = Awaited<ReturnType<typeof adminListRequests>>[number];

function RequestCard({ r, priority }: { r: Req; priority: boolean }) {
  const decide = useServerFn(adminDecideRequest);
  const qc = useQueryClient();
  const [badge, setBadge] = useState<Badge>("creator");
  const m = useMutation({
    mutationFn: decide,
    onSuccess: () => { toast.success("Solicitud actualizada"); qc.invalidateQueries(); },
    onError: () => toast.error("No se pudo actualizar"),
  });
  return (
    <div className={cn("rounded-2xl border p-4", priority ? "border-accent bg-accent/10 shadow-neon" : "border-border bg-card")}>
      <div className="grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-3">
        <Avatar src={r.profile.avatar_url} name={r.profile.display_name} />
        <Link to="/u/$handle" params={{ handle: r.profile.handle }} className="min-w-0">
          <p className="truncate font-semibold">{r.stage_name}</p>
          <p className="truncate text-sm text-muted-foreground">@{r.profile.handle} · {timeAgo(r.created_at)}</p>
        </Link>
        <span className={cn("rounded-full px-2 py-0.5 text-xs", r.status === "pending" ? "bg-primary/15 text-primary" : r.status === "approved" ? "bg-chart-4/15 text-chart-4" : "bg-destructive/15 text-destructive")}>
          {r.status === "pending" ? "Pendiente" : r.status === "approved" ? "Aprobada" : "Rechazada"}
        </span>
      </div>
      <dl className="mt-3 space-y-2 text-sm">
        <div><dt className="text-muted-foreground">Red principal</dt><dd>{r.platform}</dd></div>
        <div><dt className="text-muted-foreground">Pruebas / notas</dt><dd className="whitespace-pre-wrap break-words">{r.proof}</dd></div>
        <div><dt className="text-muted-foreground">¿Promocionará TsuGWeb?</dt><dd className={priority ? "font-bold text-accent" : ""}>{r.will_promote ? "Sí" : "No"}</dd></div>
        {r.promotion_details && <div><dt className="text-muted-foreground">Detalles de promoción</dt><dd className="whitespace-pre-wrap break-words">{r.promotion_details}</dd></div>}
      </dl>
      {r.status === "pending" && (
        <div className="mt-4 flex flex-wrap items-center gap-2">
          <BadgeSelect value={badge} onChange={setBadge} label={`Categoría para ${r.stage_name}`} />
          <Button size="sm" disabled={m.isPending} onClick={() => m.mutate({ data: { requestId: r.id, approve: true, badge } })} className="rounded-full bg-neon text-primary-foreground">Aprobar</Button>
          <Button size="sm" variant="outline" disabled={m.isPending} onClick={() => m.mutate({ data: { requestId: r.id, approve: false } })} className="rounded-full">Rechazar</Button>
        </div>
      )}
    </div>
  );
}

function Admin() {
  const { isAdmin, profile } = useAuth();
  const listUsers = useServerFn(adminListProfiles);
  const listReqs = useServerFn(adminListRequests);
  const setV = useServerFn(adminSetVerified);
  const qc = useQueryClient();
  const users = useQuery({ queryKey: ["admin-users"], queryFn: () => listUsers(), enabled: isAdmin });
  const reqs = useQuery({ queryKey: ["admin-requests"], queryFn: () => listReqs(), enabled: isAdmin });
  const m = useMutation({
    mutationFn: setV,
    onSuccess: () => { toast.success("Verificación actualizada"); qc.invalidateQueries(); },
    onError: () => toast.error("No se pudo actualizar"),
  });
  if (!profile) return <AppShell><p className="p-6 text-muted-foreground">Cargando…</p></AppShell>;
  if (!isAdmin) return <AppShell><p className="p-10 text-center text-muted-foreground">Solo los administradores pueden ver este panel.</p></AppShell>;
  const yes = (reqs.data ?? []).filter((r) => r.will_promote);
  const no = (reqs.data ?? []).filter((r) => !r.will_promote);
  const pendingYes = yes.filter((r) => r.status === "pending").length;

  return (
    <AppShell>
      <div className="border-b border-border px-4 py-4">
        <h1 className="font-display text-xl font-bold">Panel de Control Admin</h1>
        <p className="text-sm text-muted-foreground">Gestiona solicitudes TsuG verify y usuarios registrados.</p>
      </div>
      <Tabs defaultValue="solicitudes" className="p-4">
        <TabsList className="grid w-full grid-cols-2">
          <TabsTrigger value="solicitudes">Solicitudes TsuG verify</TabsTrigger>
          <TabsTrigger value="usuarios">Usuarios Registrados</TabsTrigger>
        </TabsList>

        <TabsContent value="solicitudes" className="space-y-8 pt-4">
          <section className="rounded-3xl border-2 border-accent bg-neon/10 p-4 shadow-neon">
            <h2 className="flex items-center gap-2 font-display text-lg font-bold text-neon">
              <Star className="size-5 fill-current text-accent" /> Aceptan Promocionar TsuGWeb — Prioridad
              <span className="ml-auto rounded-full bg-accent px-2 py-0.5 font-sans text-xs text-accent-foreground">{pendingYes} pendientes</span>
            </h2>
            <div className="mt-4 space-y-3">
              {reqs.isPending ? <p className="text-muted-foreground">Cargando…</p> : yes.length === 0 ? <p className="text-sm text-muted-foreground">Sin solicitudes por ahora.</p> : yes.map((r) => <RequestCard key={r.id} r={r} priority />)}
            </div>
          </section>
          <section className="rounded-3xl border border-border p-4">
            <h2 className="flex items-center gap-2 font-semibold text-muted-foreground">
              <Megaphone className="size-4" /> No Aceptan Promocionar
              <span className="ml-auto text-xs">{no.length}</span>
            </h2>
            <div className="mt-4 space-y-3">
              {no.length === 0 ? <p className="text-sm text-muted-foreground">Sin solicitudes.</p> : no.map((r) => <RequestCard key={r.id} r={r} priority={false} />)}
            </div>
          </section>
        </TabsContent>

        <TabsContent value="usuarios" className="pt-4">
          <p className="mb-2 text-sm text-muted-foreground">{users.data?.length ?? 0} usuarios registrados</p>
          {users.isPending ? <p className="text-muted-foreground">Cargando…</p> : (users.data ?? []).map((u) => (
            <div key={u.id} className="border-b border-border py-3">
              <div className="grid grid-cols-[auto_minmax(0,1fr)] items-center gap-3">
                <Avatar src={u.avatar_url} name={u.display_name} />
                <Link to="/u/$handle" params={{ handle: u.handle }} className="min-w-0">
                  <p className="flex items-center gap-1 truncate font-semibold">{u.display_name}{u.tsug_verified && <VerifiedBadge badge={u.verification_badge} />}</p>
                  <p className="truncate text-sm text-muted-foreground">@{u.handle} · <b className="text-foreground">{u.followers}</b> Seguidores · <b className="text-foreground">{u.following}</b> Siguiendo</p>
                </Link>
              </div>
              <div className="mt-2 flex flex-wrap items-center gap-3 pl-[52px]">
                <label className="flex items-center gap-2 text-sm">
                  <Switch
                    aria-label={`TsuG verify para @${u.handle}`}
                    checked={u.tsug_verified}
                    onCheckedChange={(v) => m.mutate({ data: { profileId: u.id, verified: v, badge: (u.verification_badge as Badge | null) ?? "creator" } })}
                  />
                  TsuG verify
                </label>
                {u.tsug_verified && (
                  <BadgeSelect
                    label={`Categoría de @${u.handle}`}
                    value={u.verification_badge ?? "creator"}
                    onChange={(b) => m.mutate({ data: { profileId: u.id, verified: true, badge: b } })}
                  />
                )}
              </div>
            </div>
          ))}
        </TabsContent>
      </Tabs>
    </AppShell>
  );
}
