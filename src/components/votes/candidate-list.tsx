import Link from "next/link";
import type { Candidate } from "@/lib/votes/types";
import { excerpt } from "./excerpt";
import { VoteButton } from "./vote-button";

type Props = {
  candidates: Candidate[];
  currentUserId: string | null;
  // La reseña que la persona votó esta semana, si ya votó.
  myVoteId: string | null;
};

const TAG = "rounded-md border border-border px-2 py-0.5 text-xs text-muted-foreground";

// Las reseñas que compiten esta semana. No muestra conteos: los votos se ven al cerrar la semana.
// El texto de cada reseña se muestra como texto: React escapa el contenido.
export function CandidateList({ candidates, currentUserId, myVoteId }: Props) {
  if (candidates.length === 0) {
    return (
      <p className="text-muted-foreground">
        Todavía no hay reseñas esta semana. Escribí una en la ficha de un juego y competí.{" "}
        <Link href="/juegos" className="text-primary underline-offset-4 hover:underline">
          Ver los juegos
        </Link>
      </p>
    );
  }

  return (
    <ul className="flex flex-col gap-4">
      {candidates.map((c) => {
        const isOwn = currentUserId !== null && c.user_id === currentUserId;

        return (
          <li key={c.id}>
            <article className="glass rounded-xl p-4 text-card-foreground">
              <header className="flex flex-wrap items-center gap-x-3 gap-y-1">
                <h3 className="font-medium">
                  {c.game ? (
                    <Link
                      href={`/juegos/${c.game.slug}`}
                      className="underline-offset-4 hover:text-primary hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
                    >
                      {c.game.title}
                    </Link>
                  ) : (
                    "Juego"
                  )}
                </h3>
                {c.author && (
                  <Link
                    href={`/u/${c.author.username}`}
                    className="text-sm text-muted-foreground underline-offset-4 hover:text-foreground hover:underline"
                  >
                    @{c.author.username}
                  </Link>
                )}
                {c.rating !== null && (
                  <span className="rounded-md bg-primary px-2 py-0.5 text-sm font-semibold text-primary-foreground">
                    {c.rating}
                    <span className="sr-only"> de 10</span>
                  </span>
                )}
                {isOwn && <span className={TAG}>Tu reseña</span>}
              </header>
              <p className="mt-3 whitespace-pre-line leading-7">{excerpt(c.body)}</p>
              <div className="mt-3 flex flex-wrap items-center gap-2">
                {currentUserId === null ? (
                  <Link
                    href={`/login?next=${encodeURIComponent("/semana")}`}
                    className="text-sm font-medium text-primary underline-offset-4 hover:underline"
                  >
                    Iniciá sesión para votar
                  </Link>
                ) : isOwn ? null : myVoteId === c.id ? (
                  <span className={TAG}>Tu voto</span>
                ) : myVoteId === null ? (
                  <VoteButton reviewId={c.id} />
                ) : null}
              </div>
            </article>
          </li>
        );
      })}
    </ul>
  );
}
