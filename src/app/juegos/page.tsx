import type { Metadata } from "next";
import { connection } from "next/server";
import { Suspense } from "react";
import { ArcaneBackdrop } from "@/components/decor/arcane-backdrop";
import { GameCard } from "@/components/games/game-card";
import { GamesFilter } from "@/components/games/games-filter";
import { GamesSkeleton } from "@/components/games/games-skeleton";
import { filterGames, listGenres } from "@/lib/games/filter";
import { listGames } from "@/lib/games/queries";

export const metadata: Metadata = {
  title: "Juegos | Modern RPG",
  description: "Reseñas de juegos RPG con puntuación, plataformas y géneros.",
  alternates: { canonical: "/juegos" },
};

export default function GamesPage({ searchParams }: PageProps<"/juegos">) {
  return (
    <section className="relative overflow-x-clip mx-auto w-full max-w-6xl px-4 py-10">
      <ArcaneBackdrop className="top-40 -right-48 w-[58rem]" />
      <h1 className="font-display text-3xl font-bold">Juegos</h1>
      <Suspense fallback={<GamesSkeleton />}>
        <GamesList searchParams={searchParams} />
      </Suspense>
    </section>
  );
}

function first(value: string | string[] | undefined): string {
  return (Array.isArray(value) ? value[0] : value) ?? "";
}

async function GamesList({ searchParams }: { searchParams: PageProps<"/juegos">["searchParams"] }) {
  await connection();
  const params = await searchParams;
  const query = first(params.q).slice(0, 100);
  const genre = first(params.genre) || null;

  const all = await listGames();
  const games = filterGames(all, { query, genre });

  return (
    <>
      <div className="mt-6">
        <GamesFilter genres={listGenres(all)} query={query} genre={genre} />
      </div>

      <p className="mt-6 text-sm text-muted-foreground" aria-live="polite">
        {games.length === 1 ? "1 juego" : `${games.length} juegos`}
      </p>

      {games.length === 0 ? (
        <p className="mt-4">
          {all.length === 0
            ? "Todavía no hay juegos publicados."
            : "No encontramos juegos con esos filtros."}
        </p>
      ) : (
        <ul className="mt-4 grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
          {games.map((game) => (
            <li key={game.id}>
              <GameCard game={game} />
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
