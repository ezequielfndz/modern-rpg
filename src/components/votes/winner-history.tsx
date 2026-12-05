import Link from "next/link";
import type { Winner } from "@/lib/votes/types";
import { excerpt } from "./excerpt";

function weekLabel(weekStart: string): string {
  const date = new Date(`${weekStart}T12:00:00Z`).toLocaleDateString("es-AR", {
    timeZone: "UTC",
    day: "numeric",
    month: "long",
  });
  return `Semana del ${date}`;
}

// Las ganadoras de las semanas ya cerradas, con su conteo de votos.
export function WinnerHistory({ winners }: { winners: Winner[] }) {
  if (winners.length === 0) {
    return <p className="text-muted-foreground">Todavía no se cerró ninguna semana. La primera ganadora aparece acá.</p>;
  }

  return (
    <ol className="flex flex-col gap-4">
      {winners.map((w) => (
        <li key={w.week_start}>
          <article className="glass rounded-xl p-4 text-card-foreground">
            <header className="flex flex-wrap items-center gap-x-3 gap-y-1">
              <h3 className="font-medium">{weekLabel(w.week_start)}</h3>
              <span className="rounded-md border border-border px-2 py-0.5 text-xs text-muted-foreground">
                {w.vote_count} {w.vote_count === 1 ? "voto" : "votos"}
              </span>
            </header>
            <p className="mt-2 text-sm text-muted-foreground">
              {w.review.game ? (
                <Link href={`/juegos/${w.review.game.slug}`} className="text-primary underline-offset-4 hover:underline">
                  {w.review.game.title}
                </Link>
              ) : (
                "Un juego"
              )}
              {w.review.author && (
                <>
                  {" "}
                  · por{" "}
                  <Link href={`/u/${w.review.author.username}`} className="underline-offset-4 hover:text-foreground hover:underline">
                    @{w.review.author.username}
                  </Link>
                </>
              )}
            </p>
            <p className="mt-3 whitespace-pre-line leading-7">{excerpt(w.review.body)}</p>
          </article>
        </li>
      ))}
    </ol>
  );
}
