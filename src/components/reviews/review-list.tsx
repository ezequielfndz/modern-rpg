import type { ReviewItem } from "@/lib/reviews/types";
import { DeleteReviewButton } from "./delete-review-button";

// El texto de cada reseña se muestra siempre como texto: React escapa el contenido,
// así que un "<script>" aparece escrito tal cual y nunca se ejecuta.
export function ReviewList({
  reviews,
  currentUserId,
  isAdmin,
}: {
  reviews: ReviewItem[];
  currentUserId: string | null;
  isAdmin: boolean;
}) {
  if (reviews.length === 0) {
    return <p className="text-muted-foreground">Todavía no hay reseñas. Podés ser la primera persona.</p>;
  }

  return (
    <ul className="flex flex-col gap-4">
      {reviews.map((review) => {
        const isOwn = currentUserId !== null && review.user_id === currentUserId;
        const canDelete = currentUserId !== null && (isOwn || isAdmin);
        const date = new Date(review.created_at).toLocaleDateString("es-AR", {
          timeZone: "UTC",
          day: "numeric",
          month: "long",
          year: "numeric",
        });

        return (
          <li key={review.id}>
            <article className="rounded-lg border border-border bg-card p-4 text-card-foreground">
              <header className="flex flex-wrap items-center gap-x-3 gap-y-1">
                <h3 className="font-medium">{review.author ?? "Anónimo"}</h3>
                {isOwn && (
                  <span className="rounded-md border border-border px-2 py-0.5 text-xs text-muted-foreground">
                    Tu reseña
                  </span>
                )}
                {review.rating !== null && (
                  <span className="rounded-md bg-primary px-2 py-0.5 text-sm font-semibold text-primary-foreground">
                    {review.rating}/10
                  </span>
                )}
                <time dateTime={review.created_at} className="text-sm text-muted-foreground">
                  {date}
                </time>
              </header>
              <p className="mt-3 whitespace-pre-line leading-7">{review.body}</p>
              {canDelete && (
                <div className="mt-3">
                  <DeleteReviewButton id={review.id} />
                </div>
              )}
            </article>
          </li>
        );
      })}
    </ul>
  );
}
