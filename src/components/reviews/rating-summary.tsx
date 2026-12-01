import { averageRating } from "@/lib/reviews/rating";

// Promedio de la comunidad. Sin puntuaciones no se muestra un número.
export function RatingSummary({ ratings }: { ratings: readonly number[] }) {
  const average = averageRating(ratings);

  if (average === null) {
    return <p className="text-muted-foreground">Sin puntuaciones</p>;
  }

  return (
    <p>
      <span className="font-display text-3xl font-bold text-primary">{average.toFixed(1)}<span className="sr-only"> de 10</span></span>{" "}
      <span className="text-sm text-muted-foreground">
        {ratings.length === 1 ? "1 puntuación" : `${ratings.length} puntuaciones`}
      </span>
    </p>
  );
}
