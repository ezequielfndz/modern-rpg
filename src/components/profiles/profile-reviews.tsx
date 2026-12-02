import Link from "next/link";
import type { ProfileReview } from "@/lib/profiles/types";

// Las reseñas de una persona, con enlace al juego. El texto se muestra como texto.
export function ProfileReviews({ reviews }: { reviews: ProfileReview[] }) {
  return (
    <section aria-labelledby="resenas" className="mt-10">
      <h2 id="resenas" className="font-display text-2xl font-bold">
        Reseñas
      </h2>

      {reviews.length === 0 ? (
        <p className="mt-3 text-muted-foreground">Todavía no escribió reseñas.</p>
      ) : (
        <ul className="mt-4 flex flex-col gap-4">
          {reviews.map((review) => {
            const date = new Date(review.created_at).toLocaleDateString("es-AR", {
              timeZone: "UTC",
              day: "numeric",
              month: "long",
              year: "numeric",
            });

            return (
              <li key={review.id}>
                <article className="glass rounded-xl p-4 text-card-foreground">
                  <header className="flex flex-wrap items-center gap-x-3 gap-y-1">
                    <h3 className="font-bold">
                      <Link
                        href={`/juegos/${review.game.slug}`}
                        className="underline-offset-4 hover:text-primary hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
                      >
                        {review.game.title}
                      </Link>
                    </h3>
                    {review.rating !== null && (
                      <span className="rounded-md bg-primary px-2 py-0.5 text-sm font-semibold text-primary-foreground">
                        {review.rating}
                        <span className="sr-only"> de 10</span>
                      </span>
                    )}
                    <time dateTime={review.created_at} className="text-sm text-muted-foreground">
                      {date}
                    </time>
                  </header>
                  <p className="mt-3 line-clamp-4 whitespace-pre-line leading-7">{review.body}</p>
                </article>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
