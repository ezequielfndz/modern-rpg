"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useId, useState, useTransition } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { createThread } from "@/lib/threads/actions";
import { CATEGORIES, type ThreadCategory, type ThreadKind } from "@/lib/threads/types";

const SELECT_CLASS =
  "h-9 w-full max-w-sm rounded-md border border-input bg-background px-3 text-sm outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 disabled:opacity-60";

type Props = {
  kind: ThreadKind;
  // Solo para discusiones: juegos publicados que se pueden asociar.
  games?: Array<{ id: string; title: string }>;
  defaultGameId?: string;
};

// Formulario de un hilo nuevo. Si falla, el texto queda como está para no perderlo.
export function ThreadForm({ kind, games = [], defaultGameId }: Props) {
  const uid = useId();
  const router = useRouter();
  const [category, setCategory] = useState<ThreadCategory>("general");
  const [gameId, setGameId] = useState(defaultGameId ?? "");
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [spoiler, setSpoiler] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const isDiscussion = kind === "discusion";

  function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (title.trim().length < 3) return setError("El título necesita al menos 3 caracteres.");
    if (body.trim().length < 10) return setError("El texto necesita al menos 10 caracteres.");
    setError(null);

    startTransition(async () => {
      const result = await createThread(
        isDiscussion
          ? { kind: "discusion" as const, category, game_id: gameId === "" ? null : gameId, title, body, spoiler }
          : { kind: "sugerencia" as const, title, body, spoiler },
      );
      if (result.ok) router.push(`/discusiones/${result.id}`);
      else setError(result.error);
    });
  }

  return (
    <form onSubmit={onSubmit} className="glass flex max-w-2xl flex-col gap-5 rounded-xl p-6">
      <div className="flex flex-col gap-1.5">
        <Label htmlFor={`title-${uid}`}>Título</Label>
        <Input id={`title-${uid}`} value={title} onChange={(e) => setTitle(e.target.value)} maxLength={120} required />
        <p className="text-sm text-muted-foreground">
          Sin spoilers en el título. <span aria-hidden="true">{title.length}/120</span>
        </p>
      </div>

      {isDiscussion && (
        <>
          <div className="flex flex-col gap-1.5">
            <Label htmlFor={`category-${uid}`}>Categoría</Label>
            <select
              id={`category-${uid}`}
              value={category}
              onChange={(e) => setCategory(e.target.value as ThreadCategory)}
              className={SELECT_CLASS}
            >
              {CATEGORIES.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.label}
                </option>
              ))}
            </select>
          </div>
          <div className="flex flex-col gap-1.5">
            <Label htmlFor={`game-${uid}`}>Juego (opcional)</Label>
            <select id={`game-${uid}`} value={gameId} onChange={(e) => setGameId(e.target.value)} className={SELECT_CLASS}>
              <option value="">Ninguno</option>
              {games.map((g) => (
                <option key={g.id} value={g.id}>
                  {g.title}
                </option>
              ))}
            </select>
          </div>
        </>
      )}

      <div className="flex flex-col gap-1.5">
        <Label htmlFor={`body-${uid}`}>Texto</Label>
        <Textarea id={`body-${uid}`} value={body} onChange={(e) => setBody(e.target.value)} rows={8} maxLength={5000} required />
        <p className="text-sm text-muted-foreground" aria-hidden="true">
          {body.length}/5000
        </p>
      </div>

      <label className="flex cursor-pointer items-center gap-2 text-sm">
        <input
          type="checkbox"
          checked={spoiler}
          onChange={(e) => setSpoiler(e.target.checked)}
          className="size-4 cursor-pointer accent-[var(--primary)]"
        />
        Contiene spoilers (el texto se tapa hasta que alguien lo pida)
      </label>

      <p className="text-sm text-muted-foreground">
        Todo se muestra como texto plano y los enlaces no son clicables. Leé las{" "}
        <Link href="/reglas" className="text-primary underline underline-offset-4">
          reglas de la comunidad
        </Link>{" "}
        antes de publicar.
      </p>

      <div aria-live="polite" className="min-h-5">
        {error && (
          <p role="alert" className="text-sm text-destructive">
            {error}
          </p>
        )}
      </div>

      <div>
        <Button type="submit" disabled={pending}>
          {pending ? "Publicando…" : isDiscussion ? "Publicar discusión" : "Enviar sugerencia"}
        </Button>
      </div>
    </form>
  );
}
