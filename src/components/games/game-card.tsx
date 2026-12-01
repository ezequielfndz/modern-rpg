import Image from "next/image";
import Link from "next/link";
import { coverUrl } from "@/lib/games/cover";
import type { GameSummary } from "@/lib/games/types";

export function GameCard({ game }: { game: GameSummary }) {
  const cover = coverUrl(game.cover_path);

  return (
    <article className="group relative flex flex-col overflow-hidden rounded-lg border border-border bg-card text-card-foreground transition-colors hover:border-primary focus-within:border-primary">
      <div className="relative aspect-[3/4] bg-muted">
        {cover ? (
          <Image
            src={cover}
            alt=""
            fill
            sizes="(min-width: 1024px) 25vw, (min-width: 640px) 33vw, 50vw"
            className="object-cover"
          />
        ) : (
          <div
            aria-hidden="true"
            className="flex h-full items-center justify-center font-display text-5xl text-muted-foreground"
          >
            {game.title.charAt(0)}
          </div>
        )}
        {game.is_placeholder && (
          <span className="absolute left-2 top-2 rounded-md bg-background/90 px-2 py-0.5 text-xs font-medium">
            Ejemplo
          </span>
        )}
        <span className="absolute bottom-2 right-2 rounded-md bg-primary px-2 py-0.5 text-sm font-semibold text-primary-foreground">
          {game.rating}<span className="sr-only"> de 10</span>
        </span>
      </div>
      <div className="flex flex-1 flex-col gap-2 p-4">
        <h3 className="font-display text-lg font-semibold leading-tight">
          <Link
            href={`/juegos/${game.slug}`}
            className="outline-none after:absolute after:inset-0 focus-visible:underline"
          >
            {game.title}
          </Link>
        </h3>
        <p className="text-sm text-muted-foreground">
          {game.studio} · {game.release_year}
        </p>
        <ul className="mt-auto flex flex-wrap gap-1.5" aria-label="Géneros">
          {game.genres.map((genre) => (
            <li key={genre} className="rounded-md border border-border px-2 py-0.5 text-xs text-muted-foreground">
              {genre}
            </li>
          ))}
        </ul>
      </div>
    </article>
  );
}
