import Link from "next/link";
import type { ReactNode } from "react";
import { formatThreadDate, replyCountLabel } from "@/lib/threads/format";
import type { ThreadSummary } from "@/lib/threads/types";
import { AuthorLink, GameLink, ThreadTags } from "./thread-meta";

// Una fila de la lista. El contenido de las personas es texto: React lo escapa.
export function ThreadCard({ thread, footer }: { thread: ThreadSummary; footer?: ReactNode }) {
  return (
    <article className="glass rounded-xl p-4 text-card-foreground">
      <div className="flex flex-wrap items-center gap-2">
        <ThreadTags thread={thread} />
      </div>
      <h3 className="mt-2 text-lg font-semibold text-balance">
        <Link
          href={`/discusiones/${thread.id}`}
          className="underline-offset-4 hover:text-primary hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
        >
          {thread.title}
        </Link>
      </h3>
      <p className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-muted-foreground">
        <span>
          Por <AuthorLink author={thread.author} />
        </span>
        {thread.game && (
          <span>
            Sobre <GameLink game={thread.game} />
          </span>
        )}
        <span>{replyCountLabel(thread.reply_count)}</span>
        <span>
          Última actividad: <time dateTime={thread.last_activity_at}>{formatThreadDate(thread.last_activity_at)}</time>
        </span>
      </p>
      {footer && <div className="mt-3 border-t border-border pt-3">{footer}</div>}
    </article>
  );
}
