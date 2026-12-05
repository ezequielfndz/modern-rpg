import Link from "next/link";
import type { ReviewItem } from "@/lib/reviews/types";
import { ReportButton } from "@/components/reports/report-button";
import { VoteButton } from "@/components/votes/vote-button";
import { weekStartOf } from "@/lib/votes/week";
import { DeleteReviewButton } from "./delete-review-button";

// El texto de cada reseña se muestra siempre como texto: React escapa el contenido,
// así que un "<script>" aparece escrito tal cual y nunca se ejecuta.
export function ReviewList({
  reviews,
  currentUserId,
  isAdmin,
  voting,
  winnerIds,
}: {
  reviews: ReviewItem[];
  currentUserId: string | null;
  isAdmin: boolean;
  // Si se pasa, las reseñas de esta semana se pueden votar. currentWeek es el lunes (AAAA-MM-DD).
  voting?: { currentWeek: string; myVoteId: string | null };
  // Ids de las reseñas que ganaron alguna semana: llevan la marca "Reseña de la semana".
  winnerIds?: ReadonlySet<string>;
}) {
  if (reviews.length === 0) {
    return <p className="text-muted-foreground">Todavía no hay reseñas. Podés ser la primera persona.</p>;
  }

  return (
    <ul className="flex flex-col gap-4">
      {reviews.map((review) => {
        const isOwn = currentUserId !== null && review.user_id === currentUserId;
        const canDelete = currentUserId !== null && (isOwn || isAdmin);
        const canReport = currentUserId !== null && !isOwn;
        const competes = voting !== undefined && weekStartOf(new Date(review.created_at)) === voting.currentWeek;
        const canVote = competes && canReport && voting.myVoteId === null;
        const votedThis = competes && canReport && voting.myVoteId === review.id;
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
                <h3 className="font-medium">
                  {review.username ? (
                    <Link
                      href={`/u/${review.username}`}
                      className="underline-offset-4 hover:text-primary hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
                    >
                      {review.author ?? "Anónimo"}
                    </Link>
                  ) : (
                    (review.author ?? "Anónimo")
                  )}
                </h3>
                {winnerIds?.has(review.id) && (
                  <span className="rounded-md border border-primary/60 px-2 py-0.5 text-xs font-medium text-primary">
                    Reseña de la semana
                  </span>
                )}
                {isOwn && (
                  <span className="rounded-md border border-border px-2 py-0.5 text-xs text-muted-foreground">
                    Tu reseña
                  </span>
                )}
                {review.rating !== null && (
                  <span className="rounded-md bg-primary px-2 py-0.5 text-sm font-semibold text-primary-foreground">
                    {review.rating}<span className="sr-only"> de 10</span>
                  </span>
                )}
                <time dateTime={review.created_at} className="text-sm text-muted-foreground">
                  {date}
                </time>
              </header>
              <p className="mt-3 whitespace-pre-line leading-7">{review.body}</p>
              {(isOwn || canDelete || canReport || canVote || votedThis) && (
                <div className="mt-3 flex flex-wrap items-center gap-2">
                  {isOwn && (
                    <a
                      href="#review-form"
                      className="inline-flex h-8 items-center rounded-md border border-border px-2.5 text-sm font-medium transition-colors hover:bg-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
                    >
                      Editar reseña
                    </a>
                  )}
                  {canDelete && <DeleteReviewButton id={review.id} />}
                  {canVote && <VoteButton reviewId={review.id} />}
                  {votedThis && (
                    <span className="rounded-md border border-border px-2 py-0.5 text-xs text-muted-foreground">Tu voto</span>
                  )}
                  {canReport && <ReportButton targetType="review" targetId={review.id} />}
                </div>
              )}
            </article>
          </li>
        );
      })}
    </ul>
  );
}
