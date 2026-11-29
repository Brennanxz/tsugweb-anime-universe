import { createFileRoute, Link } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import { AppShell } from "@/components/tsug/AppShell";
import { Avatar, VerifiedBadge } from "@/components/tsug/bits";
import { Switch } from "@/components/ui/switch";
import { useAuth } from "@/hooks/use-auth";
import { adminListProfiles, adminSetVerified } from "@/lib/posts.functions";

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

function Admin() {
  const { isAdmin, profile } = useAuth();
  const list = useServerFn(adminListProfiles);
  const setV = useServerFn(adminSetVerified);
  const qc = useQueryClient();
  const users = useQuery({ queryKey: ["admin-users"], queryFn: () => list(), enabled: isAdmin });
  const m = useMutation({
    mutationFn: setV,
    onSuccess: () => {
      toast.success("Verificación actualizada");
      qc.invalidateQueries();
    },
  });
  if (!profile) return <AppShell><p className="p-6 text-muted-foreground">Cargando…</p></AppShell>;
  if (!isAdmin) return <AppShell><p className="p-10 text-center text-muted-foreground">Solo los administradores pueden ver este panel.</p></AppShell>;
  return (
    <AppShell>
      <div className="border-b border-border px-4 py-4">
        <h1 className="font-display text-lg font-bold">Panel Admin</h1>
        <p className="text-sm text-muted-foreground">Otorga o quita el sello TsuG verify. Las publicaciones se eliminan desde el ícono de papelera en cada post.</p>
      </div>
      {users.isPending ? <p className="p-6 text-muted-foreground">Cargando…</p> : (users.data ?? []).map((u) => (
        <div key={u.id} className="grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-3 border-b border-border px-4 py-3">
          <Avatar src={u.avatar_url} name={u.display_name} />
          <Link to="/u/$handle" params={{ handle: u.handle }} className="min-w-0">
            <p className="flex items-center gap-1 truncate font-semibold">{u.display_name}{u.tsug_verified && <VerifiedBadge badge={u.verification_badge} />}</p>
            <p className="truncate text-sm text-muted-foreground">@{u.handle}</p>
          </Link>
          {u.verification_badge === "staff" ? (
            <span className="text-xs font-semibold text-accent">Staff</span>
          ) : (
            <Switch
              aria-label={`Verificar a @${u.handle}`}
              checked={u.tsug_verified}
              onCheckedChange={(v) => m.mutate({ data: { profileId: u.id, verified: v } })}
            />
          )}
        </div>
      ))}
    </AppShell>
  );
}
