import { formatThreadDate } from "@/lib/threads/format";
import type { Reply } from "@/lib/threads/types";
import { SpoilerGate } from "./spoiler-gate";
import { AuthorLink } from "./thread-meta";

// Las respuestas, de la más antigua a la más nueva. Un texto con spoilers se tapa con SpoilerGate.
export function ReplyList({ replies }: { replies: Reply[] }) {
  if (replies.length === 0) return <p className="text-muted-foreground">Todavía no hay respuestas.</p>;

  return (
    <ol className="flex flex-col gap-4">
      {replies.map((reply) => (
        <li key={reply.id} id={`respuesta-${reply.id}`}>
          <article className="glass rounded-xl p-4 text-card-foreground">
            <header className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm">
              <span className="font-medium">
                <AuthorLink author={reply.author} />
              </span>
              <time dateTime={reply.created_at} className="text-muted-foreground">
                {formatThreadDate(reply.created_at)}
              </time>
              {reply.hidden && (
                <span className="rounded-md border border-destructive px-2 py-0.5 text-xs text-destructive">
                  Oculta por moderación
                </span>
              )}
            </header>
            <div className="mt-3">
              {reply.spoiler ? <SpoilerGate text={reply.body} /> : <p className="whitespace-pre-line leading-7">{reply.body}</p>}
            </div>
          </article>
        </li>
      ))}
    </ol>
  );
}
