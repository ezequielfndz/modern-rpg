import Link from "next/link";
import { connection } from "next/server";
import { Suspense } from "react";
import { DeleteGameButton } from "@/components/games/delete-game-button";
import { Button } from "@/components/ui/button";
import { createClient } from "@/lib/supabase/server";

// El título y el botón se muestran al instante; solo la tabla espera los datos.
export default function AdminGamesPage() {
  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="font-display text-3xl font-bold">Juegos</h1>
        <div className="flex flex-wrap gap-2">
          <Button asChild variant="outline">
            <Link href="/admin/propuestas">Propuestas</Link>
          </Button>
          <Button asChild variant="outline">
            <Link href="/admin/reportes">Reportes</Link>
          </Button>
          <Button asChild variant="outline">
            <Link href="/admin/trivia">Trivia</Link>
          </Button>
          <Button asChild>
            <Link href="/admin/juegos/nuevo">Agregar juego</Link>
          </Button>
        </div>
      </div>

      <Suspense fallback={<p className="mt-6 text-muted-foreground">Cargando juegos…</p>}>
        <GamesTable />
      </Suspense>
    </>
  );
}

async function GamesTable() {
  await connection();
  const supabase = await createClient();
  const { data: games, error } = await supabase
    .from("games")
    .select("id, title, studio, release_year, rating")
    .order("created_at", { ascending: false });

  if (error) {
    return (
      <p role="alert" className="mt-6 text-destructive">
        No se pudieron cargar los juegos.
      </p>
    );
  }

  if (!games || games.length === 0) {
    return <p className="mt-6 text-muted-foreground">Todavía no hay juegos. Agregá el primero.</p>;
  }

  return (
    <div className="mt-6 overflow-x-auto">
      <table className="w-full text-left text-sm">
        <caption className="sr-only">Juegos cargados</caption>
        <thead>
          <tr className="border-b border-border text-muted-foreground">
            <th scope="col" className="py-2 pr-4 font-medium">Título</th>
            <th scope="col" className="py-2 pr-4 font-medium">Estudio</th>
            <th scope="col" className="py-2 pr-4 font-medium">Año</th>
            <th scope="col" className="py-2 pr-4 font-medium">Puntaje</th>
            <th scope="col" className="py-2 font-medium">Acciones</th>
          </tr>
        </thead>
        <tbody>
          {games.map((game) => (
            <tr key={game.id} className="border-b border-border">
              <th scope="row" className="py-3 pr-4 font-medium">{game.title}</th>
              <td className="py-3 pr-4">{game.studio}</td>
              <td className="py-3 pr-4">{game.release_year}</td>
              <td className="py-3 pr-4">{game.rating === null ? "Sin puntaje" : `${game.rating}/10`}</td>
              <td className="py-3">
                <div className="flex flex-wrap items-center gap-2">
                  <Button asChild variant="outline" size="sm">
                    <Link href={`/admin/juegos/${game.id}/editar`} aria-label={`Editar ${game.title}`}>
                      Editar
                    </Link>
                  </Button>
                  <DeleteGameButton id={game.id} title={game.title} />
                </div>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
