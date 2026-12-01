import { useRef, useState } from "react";
import { Link } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useQueryClient } from "@tanstack/react-query";
import { ImagePlus, Loader2, X } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/hooks/use-auth";
import { createPost } from "@/lib/posts.functions";
import { CATEGORIES, type CategoryId } from "@/lib/otaku-filter";
import { uploadMedia } from "@/lib/social";
import { Avatar } from "./bits";
import { cn } from "@/lib/utils";

export function Composer({ onDone }: { onDone?: () => void }) {
  const { user, profile } = useAuth();
  const [text, setText] = useState("");
  const [category, setCategory] = useState<CategoryId>("anime");
  const [file, setFile] = useState<File | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const input = useRef<HTMLInputElement>(null);
  const create = useServerFn(createPost);
  const qc = useQueryClient();

  if (!user || !profile) {
    return (
      <div className="border-b border-border px-4 py-5 text-sm text-muted-foreground">
        <Link to="/auth" className="font-semibold text-primary hover:underline">Inicia sesión</Link> para publicar anime, manga, fanarts, cosplay y clips.
      </div>
    );
  }

  const submit = async () => {
    setError(null);
    if (text.trim().length < 3) {
      setError("Escribe una descripción de tu publicación (mínimo 3 caracteres).");
      return;
    }
    setBusy(true);
    try {
      let mediaUrl: string | undefined;
      let mediaType: "image" | "video" | undefined;
      if (file) {
        mediaType = file.type.startsWith("video/") ? "video" : "image";
        if (file.size > 50 * 1024 * 1024) {
          setError("El archivo es demasiado grande (máximo 50 MB).");
          return;
        }
        try {
          mediaUrl = await uploadMedia(user.id, file);
        } catch (e) {
          console.error(e);
          setError("No se pudo subir el archivo. Revisa tu conexión o prueba con otro archivo.");
          toast.error("Error al subir el archivo");
          return;
        }
      }
      const res = await create({
        data: { content: text, category, ...(mediaUrl ? { mediaUrl } : {}), ...(mediaType ? { mediaType } : {}) },
      });
      if (!res.ok) {
        setError(res.error);
        toast.error(res.error);
        return;
      }
      toast.success("¡Publicado! ✨");
      setText("");
      setFile(null);
      qc.invalidateQueries();
      onDone?.();
    } catch (e) {
      console.error(e);
      setError("No se pudo conectar con el servidor para publicar. Inténtalo de nuevo en unos segundos.");
      toast.error("No se pudo publicar");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="border-b border-border px-4 py-4">
      <div className="flex gap-3">
        <Avatar src={profile.avatar_url} name={profile.display_name} />
        <div className="min-w-0 flex-1">
          <textarea
            value={text}
            onChange={(e) => setText(e.target.value)}
            maxLength={1000}
            rows={2}
            placeholder="¿Qué está pasando en tu universo anime?"
            aria-label="Texto de la publicación"
            className="w-full resize-none bg-transparent text-lg outline-hidden placeholder:text-muted-foreground"
          />
          {file && (
            <div className="relative mt-2 overflow-hidden rounded-2xl border border-border">
              {file.type.startsWith("video/") ? (
                <video src={URL.createObjectURL(file)} className="max-h-72 w-full" muted />
              ) : (
                <img src={URL.createObjectURL(file)} alt="" className="max-h-72 w-full object-cover" />
              )}
              <button onClick={() => setFile(null)} aria-label="Quitar archivo" className="absolute right-2 top-2 rounded-full bg-background/80 p-1">
                <X className="size-4" />
              </button>
            </div>
          )}
          <div className="no-scrollbar mt-2 flex gap-1.5 overflow-x-auto">
            {CATEGORIES.map((c) => (
              <button
                key={c.id}
                onClick={() => setCategory(c.id)}
                className={cn(
                  "shrink-0 rounded-full border px-3 py-1 text-xs",
                  category === c.id ? "border-primary bg-primary/15 text-primary" : "border-border text-muted-foreground",
                )}
              >
                {c.label}
              </button>
            ))}
          </div>
          {error && <p role="alert" className="mt-3 rounded-xl border border-destructive/50 bg-destructive/10 p-3 text-sm text-destructive">{error}</p>}
          <div className="mt-3 flex items-center justify-between border-t border-border pt-3">
            <button onClick={() => input.current?.click()} className="flex items-center gap-1 text-sm text-primary" aria-label="Añadir imagen o clip">
              <ImagePlus className="size-5" /> Imagen / Clip
            </button>
            <input
              ref={input}
              type="file"
              accept="image/*,video/mp4,video/webm,video/quicktime"
              hidden
              onChange={(e) => {
                const f = e.target.files?.[0];
                if (f && f.size > 50 * 1024 * 1024) return setError("El archivo supera 50 MB.");
                setFile(f ?? null);
                e.target.value = "";
              }}
            />
            <Button onClick={submit} disabled={busy} className="rounded-full bg-neon px-5 font-semibold text-primary-foreground shadow-neon hover:opacity-90">
              {busy ? <><Loader2 className="size-4 animate-spin" /> Revisando…</> : "Publicar"}
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}
