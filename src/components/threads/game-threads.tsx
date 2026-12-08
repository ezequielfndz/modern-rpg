import Link from "next/link";
import type { ThreadSummary } from "@/lib/threads/types";
import { ThreadCard } from "./thread-card";

// Las últimas discusiones de un juego, para su ficha.
export function GameThreads({ threads, gameSlug, gameTitle }: { threads: ThreadSummary[]; gameSlug: string; gameTitle: string }) {
  return (
    <section aria-labelledby="discusiones-juego">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2 id="discusiones-juego" className="font-display text-2xl font-bold">
          Discusiones de este juego
        </h2>
        <div className="flex flex-wrap items-center gap-3">
          {threads.length > 0 && (
            <Link
              href={`/discusiones?juego=${gameSlug}`}
              className="text-sm text-muted-foreground underline underline-offset-4 hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
            >
              Ver todas
            </Link>
          )}
          <Link
            href={`/discusiones/nuevo?juego=${gameSlug}`}
            className="inline-flex h-9 items-center rounded-md bg-primary px-3 text-sm font-semibold text-primary-foreground transition-opacity hover:opacity-90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
          >
            Abrir una discusión
          </Link>
        </div>
      </div>
      {threads.length === 0 ? (
        <p className="mt-3 text-muted-foreground">Todavía no hay discusiones de este juego ({gameTitle}).</p>
      ) : (
        <ul className="mt-4 flex flex-col gap-4">
          {threads.map((thread) => (
            <li key={thread.id}>
              <ThreadCard thread={thread} />
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
