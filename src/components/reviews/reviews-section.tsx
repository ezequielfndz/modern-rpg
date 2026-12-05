import Link from "next/link";
import { connection } from "next/server";
import { Button } from "@/components/ui/button";
import { getCurrentUser } from "@/lib/auth/session";
import { listReviews } from "@/lib/reviews/queries";
import { getMyVote, listWinningReviewIds } from "@/lib/votes/queries";
import { weekStartOf } from "@/lib/votes/week";
import { RatingSummary } from "./rating-summary";
import { ReviewForm } from "./review-form";
import { ReviewList } from "./review-list";

// Promedio, formulario (solo con sesión) y lista de reseñas de un juego.
// Lee la sesión, así que se usa dentro de un <Suspense>.
export async function ReviewsSection({ gameId, slug }: { gameId: string; slug: string }) {
  await connection();
  const [user, reviews, myVote] = await Promise.all([getCurrentUser(), listReviews(gameId), getMyVote()]);

  const winnerIds = await listWinningReviewIds(reviews.map((r) => r.id));

  const own = user ? (reviews.find((r) => r.user_id === user.id) ?? null) : null;
  const ratings = reviews.flatMap((r) => (r.rating === null ? [] : [r.rating]));

  return (
    <section aria-labelledby="opiniones" className="border-t border-border pt-8">
      <h2 id="opiniones" className="font-display text-2xl font-bold">
        Opiniones de la comunidad
      </h2>
      <div className="mt-3">
        <RatingSummary ratings={ratings} />
      </div>

      <div className="mt-6">
        {user ? (
          <ReviewForm
            key={own?.id ?? "nueva"}
            gameId={gameId}
            existing={own ? { rating: own.rating, body: own.body } : null}
          />
        ) : (
          <Button asChild>
            <Link href={`/login?next=${encodeURIComponent(`/juegos/${slug}`)}`}>
              Iniciar sesión para reseñar
            </Link>
          </Button>
        )}
      </div>

      <div className="mt-8">
        <ReviewList
          reviews={reviews}
          currentUserId={user?.id ?? null}
          isAdmin={user?.role === "admin"}
          winnerIds={winnerIds}
          voting={user ? { currentWeek: weekStartOf(), myVoteId: myVote?.review_id ?? null } : undefined}
        />
      </div>
    </section>
  );
}
