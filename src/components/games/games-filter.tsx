import Link from "next/link";
import { Button } from "@/components/ui/button";

// Formulario GET: la búsqueda y el género viajan en la URL (?q=...&genre=...),
// así que funciona sin JavaScript y se puede compartir el enlace.
export function GamesFilter({
  genres,
  query,
  genre,
}: {
  genres: string[];
  query: string;
  genre: string | null;
}) {
  const active = query !== "" || genre !== null;

  return (
    <form action="/juegos" method="get" role="search" className="flex flex-wrap items-end gap-3">
      <div className="flex min-w-56 flex-1 flex-col gap-1.5">
        <label htmlFor="q" className="text-sm font-medium">
          Buscar
        </label>
        <input
          id="q"
          name="q"
          type="search"
          defaultValue={query}
          placeholder="Título, estudio o género"
          className="h-9 rounded-md border border-input bg-background px-3 text-sm outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50"
        />
      </div>
      <div className="flex flex-col gap-1.5">
        <label htmlFor="genre" className="text-sm font-medium">
          Género
        </label>
        <select
          id="genre"
          name="genre"
          defaultValue={genre ?? ""}
          className="h-9 rounded-md border border-input bg-background px-3 text-sm outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50"
        >
          <option value="">Todos</option>
          {genres.map((g) => (
            <option key={g} value={g}>
              {g}
            </option>
          ))}
        </select>
      </div>
      <Button type="submit">Filtrar</Button>
      {active && (
        <Button asChild variant="ghost">
          <Link href="/juegos">Limpiar</Link>
        </Button>
      )}
    </form>
  );
}
