import Link from "next/link";

// Contenido de la celda "Puntaje de Ezequiel" de la ficha.
export function EditorScore({ rating }: { rating: number | null }) {
  if (rating === null) return <span className="text-base font-normal text-muted-foreground">Todavía sin puntaje</span>;
  return (
    <>
      {rating}
      <span className="sr-only"> de 10</span>
    </>
  );
}

export function GameReview({ body }: { body: string | null }) {
  const text = body?.trim() ? body : null;
  return (
    <>
      <h2 className="mt-8 font-display text-2xl font-bold">Reseña</h2>
      {/* Texto plano: React escapa el contenido, nunca se interpreta como HTML. */}
      {text ? (
        <p className="mt-3 max-w-prose whitespace-pre-line leading-7">{text}</p>
      ) : (
        <p className="mt-3 max-w-prose leading-7 text-muted-foreground">Todavía sin reseña del editor.</p>
      )}
    </>
  );
}

export function ProposedBy({ username }: { username: string | null }) {
  if (!username) return null;
  return (
    <p className="mt-2 text-sm text-muted-foreground">
      Propuesto por{" "}
      <Link href={`/u/${username}`} className="text-primary underline underline-offset-4">
        @{username}
      </Link>
    </p>
  );
}
