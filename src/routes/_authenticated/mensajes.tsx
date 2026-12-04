import { useEffect, useRef, useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { zodValidator, fallback } from "@tanstack/zod-adapter";
import { z } from "zod";
import { ArrowLeft, ImagePlus, Loader2, Plus, Send, Smile, Users } from "lucide-react";
import { toast } from "sonner";
import { AppShell } from "@/components/tsug/AppShell";
import { Avatar, timeAgo } from "@/components/tsug/bits";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/use-auth";
import { CHAT_EMOJIS, GROUP_TOPICS, isAllowedChatImage } from "@/lib/community";
import { cn } from "@/lib/utils";

const search = z.object({
  tab: fallback(z.string(), "privados").default("privados"),
  room: z.string().optional().catch(undefined),
});

export const Route = createFileRoute("/_authenticated/mensajes")({
  validateSearch: zodValidator(search),
  head: () => ({
    meta: [
      { title: "Mensajes — TsuGWeb" },
      { name: "description", content: "Chats privados y grupos otaku en TsuGWeb." },
      { property: "og:title", content: "Mensajes — TsuGWeb" },
      { property: "og:description", content: "Chats privados y grupos otaku." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: Messages,
});

type Person = { id: string; handle: string; display_name: string; avatar_url: string | null };
type Room = { id: string; kind: string; name: string; topic: string; others: Person[] };

function useRooms(profileId?: string) {
  return useQuery({
    queryKey: ["chat-rooms", profileId],
    enabled: !!profileId,
    queryFn: async () => {
      const { data: mine } = await supabase.from("chat_members").select("room_id, room:chat_rooms(id, kind, name, topic)").eq("profile_id", profileId!);
      const ids = (mine ?? []).map((m) => m.room_id);
      const { data: members } = ids.length
        ? await supabase.from("chat_members").select("room_id, profile:profiles(id, handle, display_name, avatar_url)").in("room_id", ids)
        : { data: [] };
      return (mine ?? []).flatMap((m) => {
        const r = m.room as unknown as Omit<Room, "others"> | null;
        if (!r) return [];
        const others = (members ?? []).filter((x) => x.room_id === r.id).map((x) => x.profile as unknown as Person).filter((p) => p && p.id !== profileId);
        return [{ ...r, others }];
      });
    },
  });
}

function roomTitle(r: Room) {
  return r.kind === "group" ? r.name : (r.others[0]?.display_name ?? "Chat privado");
}

function ChatImage({ path }: { path: string }) {
  const q = useQuery({
    queryKey: ["chat-image", path],
    staleTime: 50 * 60 * 1000,
    queryFn: async () => (await supabase.storage.from("chat-images").createSignedUrl(path, 3600)).data?.signedUrl ?? null,
  });
  return q.data ? <img src={q.data} alt="Imagen compartida" className="mt-1 max-h-72 rounded-xl object-cover" loading="lazy" /> : <div className="mt-1 h-40 w-56 animate-pulse rounded-xl bg-secondary" />;
}

function Conversation({ room, me, userId }: { room: Room; me: string; userId: string }) {
  const qc = useQueryClient();
  const [text, setText] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [emoji, setEmoji] = useState(false);
  const input = useRef<HTMLInputElement>(null);
  const end = useRef<HTMLDivElement>(null);
  const key = ["chat-messages", room.id];
  const msgs = useQuery({
    queryKey: key,
    queryFn: async () => {
      const { data } = await supabase.from("chat_messages").select("id, body, image_path, created_at, sender:profiles(id, handle, display_name, avatar_url)").eq("room_id", room.id).order("created_at", { ascending: false }).limit(100);
      return (data ?? []).reverse() as unknown as { id: string; body: string; image_path: string | null; created_at: string; sender: Person }[];
    },
  });
  useEffect(() => {
    const ch = supabase.channel(`room-${room.id}`)
      .on("postgres_changes", { event: "INSERT", schema: "public", table: "chat_messages", filter: `room_id=eq.${room.id}` }, () => qc.invalidateQueries({ queryKey: key }))
      .subscribe();
    return () => { supabase.removeChannel(ch); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [room.id, qc]);
  useEffect(() => { end.current?.scrollIntoView({ block: "end" }); }, [msgs.data?.length]);
  const send = useMutation({
    mutationFn: async () => {
      let image_path: string | null = null;
      if (file) {
        const ext = file.type.split("/")[1]?.replace("jpeg", "jpg") ?? "png";
        image_path = `${room.id}/${userId}/${crypto.randomUUID()}.${ext}`;
        const up = await supabase.storage.from("chat-images").upload(image_path, file, { contentType: file.type });
        if (up.error) throw up.error;
      }
      const { error } = await supabase.from("chat_messages").insert({ room_id: room.id, sender_id: me, body: text.trim(), image_path });
      if (error) throw error;
    },
    onSuccess: () => { setText(""); setFile(null); qc.invalidateQueries({ queryKey: key }); },
    onError: () => toast.error("No se pudo enviar el mensaje."),
  });
  const canSend = (text.trim().length > 0 || !!file) && !send.isPending;
  return (
    <div className="flex h-[calc(100dvh-5rem)] flex-col sm:h-dvh">
      <div className="grid grid-cols-[auto_minmax(0,1fr)] items-center gap-3 border-b border-border px-3 py-3">
        <Link to="/mensajes" search={{ tab: room.kind === "group" ? "grupos" : "privados", room: undefined }} aria-label="Volver" className="rounded-full p-2 hover:bg-card"><ArrowLeft className="size-5" /></Link>
        <div className="min-w-0">
          <p className="truncate font-semibold">{roomTitle(room)}</p>
          <p className="truncate text-xs text-muted-foreground">{room.kind === "group" ? `${room.topic} · ${room.others.length + 1} miembros` : `@${room.others[0]?.handle ?? ""}`}</p>
        </div>
      </div>
      <div className="flex-1 space-y-3 overflow-y-auto p-4">
        {msgs.isPending && <p className="text-sm text-muted-foreground">Cargando…</p>}
        {msgs.data?.length === 0 && <p className="py-10 text-center text-sm text-muted-foreground">Empieza la conversación ✨</p>}
        {msgs.data?.map((m) => {
          const mine = m.sender?.id === me;
          return (
            <div key={m.id} className={cn("flex gap-2", mine && "flex-row-reverse")}>
              {!mine && <Avatar src={m.sender?.avatar_url} name={m.sender?.display_name ?? "?"} className="size-8" />}
              <div className={cn("max-w-[80%] rounded-2xl px-3 py-2", mine ? "bg-primary/20" : "bg-card")}>
                {!mine && room.kind === "group" && <p className="text-xs font-semibold text-primary">{m.sender?.display_name}</p>}
                {m.body && <p className="whitespace-pre-wrap break-words">{m.body}</p>}
                {m.image_path && <ChatImage path={m.image_path} />}
                <p className="mt-1 text-[10px] text-muted-foreground">{timeAgo(m.created_at)}</p>
              </div>
            </div>
          );
        })}
        <div ref={end} />
      </div>
      <form onSubmit={(e) => { e.preventDefault(); if (canSend) send.mutate(); }} className="border-t border-border p-3">
        {file && <p className="mb-2 flex items-center justify-between rounded-lg bg-card px-3 py-2 text-sm">🖼️ {file.name}<button type="button" onClick={() => setFile(null)} className="text-muted-foreground">Quitar</button></p>}
        {emoji && (
          <div className="mb-2 flex flex-wrap gap-1 rounded-xl border border-border bg-card p-2">
            {CHAT_EMOJIS.map((e) => <button type="button" key={e} onClick={() => setText((t) => t + e)} className="rounded p-1 text-xl hover:bg-secondary" aria-label={`Añadir ${e}`}>{e}</button>)}
          </div>
        )}
        <div className="grid grid-cols-[auto_auto_minmax(0,1fr)_auto] items-center gap-1">
          <button type="button" onClick={() => setEmoji((v) => !v)} aria-label="Emojis" className="rounded-full p-2 text-primary hover:bg-card"><Smile className="size-5" /></button>
          <button type="button" onClick={() => input.current?.click()} aria-label="Enviar imagen" className="rounded-full p-2 text-primary hover:bg-card"><ImagePlus className="size-5" /></button>
          <input ref={input} type="file" accept="image/jpeg,image/png,image/webp,image/gif" hidden onChange={(e) => {
            const f = e.target.files?.[0]; e.target.value = "";
            if (!f) return;
            if (!isAllowedChatImage(f)) return void toast.error("Solo imágenes JPG, PNG, WebP o GIF de hasta 10 MB.");
            setFile(f);
          }} />
          <Input value={text} onChange={(e) => setText(e.target.value)} maxLength={2000} placeholder="Escribe un mensaje…" aria-label="Mensaje" className="rounded-full" />
          <Button type="submit" size="icon" disabled={!canSend} aria-label="Enviar" className="rounded-full bg-neon text-primary-foreground">
            {send.isPending ? <Loader2 className="size-4 animate-spin" /> : <Send className="size-4" />}
          </Button>
        </div>
      </form>
    </div>
  );
}

function NewPrivate() {
  const [q, setQ] = useState("");
  const navigate = Route.useNavigate();
  const { profile } = useAuth();
  const people = useQuery({
    queryKey: ["chat-people", q],
    enabled: q.trim().length >= 2,
    queryFn: async () => {
      const term = q.trim().replace(/[%,()]/g, "");
      const { data } = await supabase.from("profiles").select("id, handle, display_name, avatar_url").not("user_id", "is", null).or(`handle.ilike.%${term}%,display_name.ilike.%${term}%`).limit(8);
      return ((data ?? []) as Person[]).filter((p) => p.id !== profile?.id);
    },
  });
  const open = useMutation({
    mutationFn: async (peer: string) => {
      const { data, error } = await supabase.rpc("open_private_chat", { peer });
      if (error) throw error;
      return data;
    },
    onSuccess: (room) => navigate({ search: { tab: "privados", room } }),
    onError: () => toast.error("No se pudo abrir el chat."),
  });
  return (
    <div className="rounded-2xl border border-border bg-card p-3">
      <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Buscar @usuario para chatear" aria-label="Buscar usuario para chatear" />
      {people.data?.map((p) => (
        <button key={p.id} onClick={() => open.mutate(p.id)} className="mt-2 grid w-full grid-cols-[auto_minmax(0,1fr)] items-center gap-3 rounded-xl p-2 text-left hover:bg-secondary">
          <Avatar src={p.avatar_url} name={p.display_name} className="size-8" />
          <span className="min-w-0 truncate">{p.display_name} <span className="text-muted-foreground">@{p.handle}</span></span>
        </button>
      ))}
    </div>
  );
}

function Groups({ rooms }: { rooms: Room[] }) {
  const qc = useQueryClient();
  const navigate = Route.useNavigate();
  const [name, setName] = useState("");
  const [topic, setTopic] = useState<string>("Anime");
  const mineIds = new Set(rooms.map((r) => r.id));
  const all = useQuery({
    queryKey: ["chat-groups"],
    queryFn: async () => (await supabase.from("chat_rooms").select("id, name, topic").eq("kind", "group").order("created_at", { ascending: false }).limit(100)).data ?? [],
  });
  const create = useMutation({
    mutationFn: async () => {
      const { data, error } = await supabase.rpc("create_otaku_group", { group_name: name, group_topic: topic });
      if (error) throw error;
      return data;
    },
    onSuccess: async (room) => { setName(""); await qc.invalidateQueries({ queryKey: ["chat-rooms"] }); qc.invalidateQueries({ queryKey: ["chat-groups"] }); navigate({ search: { tab: "grupos", room } }); },
    onError: () => toast.error("El nombre debe tener entre 3 y 60 caracteres."),
  });
  const join = useMutation({
    mutationFn: async (room: string) => { const { error } = await supabase.rpc("join_otaku_group", { room }); if (error) throw error; return room; },
    onSuccess: async (room) => { await qc.invalidateQueries({ queryKey: ["chat-rooms"] }); navigate({ search: { tab: "grupos", room } }); },
    onError: () => toast.error("No se pudo unir al grupo."),
  });
  return (
    <div className="space-y-4">
      <form onSubmit={(e) => { e.preventDefault(); create.mutate(); }} className="grid gap-2 rounded-2xl border border-border bg-card p-3 sm:grid-cols-[minmax(0,1fr)_auto_auto]">
        <Input value={name} onChange={(e) => setName(e.target.value)} maxLength={60} placeholder="Nombre del grupo" aria-label="Nombre del grupo" />
        <select value={topic} onChange={(e) => setTopic(e.target.value)} aria-label="Tema del grupo" className="h-9 rounded-md border border-input bg-background px-2 text-sm">
          {GROUP_TOPICS.map((t) => <option key={t}>{t}</option>)}
        </select>
        <Button type="submit" disabled={create.isPending} className="bg-neon text-primary-foreground"><Plus className="size-4" /> Crear grupo</Button>
      </form>
      {(all.data ?? []).map((g) => (
        <div key={g.id} className="grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-3 rounded-2xl border border-border p-3">
          <div className="grid size-10 place-items-center rounded-full bg-accent/20 text-accent"><Users className="size-5" /></div>
          <div className="min-w-0"><p className="truncate font-semibold">{g.name}</p><p className="text-xs text-muted-foreground">{g.topic}</p></div>
          {mineIds.has(g.id) ? (
            <Button asChild size="sm" variant="outline" className="rounded-full"><Link to="/mensajes" search={{ tab: "grupos", room: g.id }}>Abrir</Link></Button>
          ) : (
            <Button size="sm" onClick={() => join.mutate(g.id)} disabled={join.isPending} className="rounded-full bg-neon text-primary-foreground">Unirme</Button>
          )}
        </div>
      ))}
      {all.data?.length === 0 && <p className="text-center text-sm text-muted-foreground">Aún no hay grupos. ¡Crea el primero!</p>}
    </div>
  );
}

function Messages() {
  const { tab, room } = Route.useSearch();
  const { profile, user } = useAuth();
  const rooms = useRooms(profile?.id);
  const current = rooms.data?.find((r) => r.id === room);
  if (!profile || !user) return <AppShell><p className="p-6 text-muted-foreground">Cargando…</p></AppShell>;
  if (room && current) return <AppShell><Conversation room={current} me={profile.id} userId={user.id} /></AppShell>;
  const isGroups = tab === "grupos";
  const list = (rooms.data ?? []).filter((r) => (isGroups ? r.kind === "group" : r.kind === "private"));
  return (
    <AppShell>
      <h1 className="border-b border-border px-4 py-4 font-display text-lg font-bold">Mensajes</h1>
      <div className="grid grid-cols-2 border-b border-border">
        {([["privados", "Chats Privados"], ["grupos", "Grupos Otaku"]] as const).map(([id, label]) => (
          <Link key={id} to="/mensajes" search={{ tab: id, room: undefined }} className={cn("py-3 text-center font-semibold", tab === id ? "border-b-2 border-primary text-primary" : "text-muted-foreground")}>{label}</Link>
        ))}
      </div>
      <div className="space-y-4 p-4">
        <p className="text-xs text-muted-foreground">Comparte texto, emojis e imágenes.</p>
        {isGroups ? <Groups rooms={rooms.data ?? []} /> : <NewPrivate />}
        {!isGroups && list.map((r) => (
          <Link key={r.id} to="/mensajes" search={{ tab: "privados", room: r.id }} className="grid grid-cols-[auto_minmax(0,1fr)] items-center gap-3 rounded-2xl p-3 hover:bg-card">
            <Avatar src={r.others[0]?.avatar_url} name={roomTitle(r)} />
            <div className="min-w-0"><p className="truncate font-semibold">{roomTitle(r)}</p><p className="truncate text-sm text-muted-foreground">@{r.others[0]?.handle}</p></div>
          </Link>
        ))}
        {!isGroups && rooms.data && list.length === 0 && <p className="text-center text-sm text-muted-foreground">Busca a alguien para iniciar un chat privado.</p>}
      </div>
    </AppShell>
  );
}
