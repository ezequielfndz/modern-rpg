import Link from "next/link";
import { connection } from "next/server";
import { getFeaturedReview } from "@/lib/votes/queries";
import type { Winner } from "@/lib/votes/types";
import { excerpt } from "./excerpt";
import { weekLabel } from "./week-label";

// La reseña ganadora de la última semana cerrada, o una invitación a votar si todavía no hubo ninguna.
export function FeaturedReviewCard({ winner }: { winner: Winner | null }) {
  return (
    <section aria-labelledby="resena-semana" className="mx-auto w-full max-w-6xl px-4 pb-8">
      <div className="glass relative overflow-hidden rounded-2xl p-6 sm:p-8">
        <div className="hero-glow absolute inset-0 opacity-50" aria-hidden="true" />
        <div className="relative max-w-3xl">
          <h2 id="resena-semana" className="font-display text-2xl font-bold">
            Reseña de la semana
          </h2>

          {winner ? (
            <>
              <p className="mt-1 text-sm text-muted-foreground">
                {weekLabel(winner.week_start)} · {winner.vote_count} {winner.vote_count === 1 ? "voto" : "votos"}
              </p>
              <p className="mt-4 font-medium">
                {winner.review.game ? (
                  <Link
                    href={`/juegos/${winner.review.game.slug}`}
                    className="text-primary underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
                  >
                    {winner.review.game.title}
                  </Link>
                ) : (
                  "Un juego"
                )}
                {winner.review.author && (
                  <span className="font-normal text-muted-foreground">
                    {" "}
                    · por{" "}
                    <Link href={`/u/${winner.review.author.username}`} className="underline-offset-4 hover:text-foreground hover:underline">
                      @{winner.review.author.username}
                    </Link>
                  </span>
                )}
                {winner.review.rating !== null && (
                  <span className="ml-3 rounded-md bg-primary px-2 py-0.5 text-sm font-semibold text-primary-foreground">
                    {winner.review.rating}
                    <span className="sr-only"> de 10</span>
                  </span>
                )}
              </p>
              <blockquote className="mt-3 whitespace-pre-line leading-7">{excerpt(winner.review.body, 400)}</blockquote>
            </>
          ) : (
            <p className="mt-3 text-muted-foreground">
              Todavía no hay una ganadora. Cuando cierre la primera semana con votos, su reseña queda destacada acá.
            </p>
          )}

          <Link
            href="/semana"
            className="mt-5 inline-block text-sm font-medium text-primary underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
          >
            {winner ? "Ver las ganadoras y votar esta semana" : "Votar esta semana"}
          </Link>
        </div>
      </div>
    </section>
  );
}

// Lee la base en cada petición, así que se usa dentro de un <Suspense>. Si falla, la portada no se rompe.
export async function FeaturedReview() {
  await connection();
  const winner = await getFeaturedReview().catch(() => null);
  return <FeaturedReviewCard winner={winner} />;
}
