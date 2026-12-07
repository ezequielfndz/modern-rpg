import Link from "next/link";
import { formatThreadDate } from "@/lib/threads/format";
import type { ThreadDetail } from "@/lib/threads/types";
import { SpoilerGate } from "./spoiler-gate";
import { AuthorLink, GameLink, ThreadTags } from "./thread-meta";

// El hilo completo. El título nunca se tapa; el texto con spoilers sí.
export function ThreadView({ thread }: { thread: ThreadDetail }) {
  const back = thread.kind === "sugerencia" ? { href: "/sugerencias", label: "← Todas las sugerencias" } : { href: "/discusiones", label: "← Todas las discusiones" };

  return (
    <article>
      <Link href={back.href} className="text-sm text-muted-foreground hover:text-foreground">
        {back.label}
      </Link>
      <div className="mt-4 flex flex-wrap items-center gap-2">
        <ThreadTags thread={thread} />
      </div>
      <h1 className="mt-3 font-display text-3xl font-bold text-balance sm:text-4xl">{thread.title}</h1>
      <p className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-muted-foreground">
        <span>
          Por <AuthorLink author={thread.author} />
        </span>
        {thread.game && (
          <span>
            Sobre <GameLink game={thread.game} />
          </span>
        )}
        <time dateTime={thread.created_at}>{formatThreadDate(thread.created_at)}</time>
      </p>

      {thread.hidden && (
        <p role="note" className="mt-4 rounded-lg border border-destructive p-3 text-sm text-destructive">
          Oculto por moderación. Solo lo ves vos, como administrador.
        </p>
      )}

      <div className="glass mt-6 rounded-xl p-5">
        {thread.spoiler ? <SpoilerGate text={thread.body} /> : <p className="whitespace-pre-line leading-7">{thread.body}</p>}
      </div>

      {thread.closed && (
        <p role="note" className="mt-4 rounded-lg border border-border p-3 text-sm text-muted-foreground">
          Este hilo está cerrado: se puede leer, pero ya no admite respuestas.
        </p>
      )}
    </article>
  );
}
