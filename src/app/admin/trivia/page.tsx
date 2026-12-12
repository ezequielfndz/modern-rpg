import Link from "next/link";
import { connection } from "next/server";
import { Suspense } from "react";
import { DeleteQuestionButton } from "@/components/trivia/delete-question-button";
import { Button } from "@/components/ui/button";
import { filterQuestions, parseFilter, summarize, truncate } from "@/lib/trivia/admin";
import { listAdminQuestions, listGameOptions } from "@/lib/trivia/admin-queries";

export default function AdminTriviaPage({ searchParams }: PageProps<"/admin/trivia">) {
  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="font-display text-3xl font-bold">Trivia</h1>
        <div className="flex flex-wrap gap-2">
          <Button asChild variant="outline">
            <Link href="/admin/juegos">Juegos</Link>
          </Button>
          <Button asChild>
            <Link href="/admin/trivia/nuevo">Agregar pregunta</Link>
          </Button>
        </div>
      </div>

      <Suspense fallback={<p className="mt-6 text-muted-foreground">Cargando preguntas…</p>}>
        <QuestionsTable searchParams={searchParams} />
      </Suspense>
    </>
  );
}

async function QuestionsTable({ searchParams }: { searchParams: PageProps<"/admin/trivia">["searchParams"] }) {
  await connection();
  const filter = parseFilter((await searchParams).juego);
  const [all, games] = await Promise.all([listAdminQuestions(), listGameOptions()]);

  if (!all) {
    return (
      <p role="alert" className="mt-6 text-destructive">
        No se pudieron cargar las preguntas.
      </p>
    );
  }

  const summary = summarize(all);
  const rows = filterQuestions(all, filter);
  const selected = filter.kind === "game" ? filter.id : filter.kind === "general" ? "general" : "";

  return (
    <>
      <p className="mt-4 text-sm text-muted-foreground">
        {summary.total} {summary.total === 1 ? "pregunta" : "preguntas"}: {summary.published} publicadas y {summary.drafts}{" "}
        {summary.drafts === 1 ? "borrador" : "borradores"}.
      </p>
      {summary.missingForMix > 0 && (
        <p className="mt-2 rounded-md border border-border p-3 text-sm">
          Faltan {summary.missingForMix} preguntas publicadas para poder jugar a la mezcla (hacen falta 10).
        </p>
      )}

      <form method="get" action="/admin/trivia" className="mt-6 flex flex-wrap items-end gap-3">
        <div className="flex flex-col gap-1">
          <label htmlFor="juego" className="text-sm font-medium">
            Filtrar por juego
          </label>
          <select id="juego" name="juego" defaultValue={selected} className="h-10 rounded-md border border-border bg-background px-3 text-sm">
            <option value="">Todas</option>
            <option value="general">Generales (sin juego)</option>
            {games.map((game) => (
              <option key={game.id} value={game.id}>
                {game.title}
              </option>
            ))}
          </select>
        </div>
        <Button type="submit" variant="outline">
          Filtrar
        </Button>
      </form>

      {rows.length === 0 ? (
        <p className="mt-6 text-muted-foreground">
          {all.length === 0 ? "Todavía no hay preguntas. Agregá la primera." : "No hay preguntas con ese filtro."}
        </p>
      ) : (
        <div className="mt-6 overflow-x-auto">
          <table className="w-full text-left text-sm">
            <caption className="sr-only">Preguntas de la trivia</caption>
            <thead>
              <tr className="border-b border-border text-muted-foreground">
                <th scope="col" className="py-2 pr-4 font-medium">Pregunta</th>
                <th scope="col" className="py-2 pr-4 font-medium">Juego</th>
                <th scope="col" className="py-2 pr-4 font-medium">Estado</th>
                <th scope="col" className="py-2 font-medium">Acciones</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((row) => (
                <tr key={row.id} className="border-b border-border">
                  <th scope="row" className="py-3 pr-4 font-medium">{truncate(row.body, 90)}</th>
                  <td className="py-3 pr-4">{row.game_title ?? "General"}</td>
                  <td className="py-3 pr-4">{row.published ? "Publicada" : "Borrador"}</td>
                  <td className="py-3">
                    <div className="flex flex-wrap items-center gap-2">
                      <Button asChild variant="outline" size="sm">
                        <Link href={`/admin/trivia/${row.id}/editar`} aria-label={`Editar la pregunta ${truncate(row.body, 40)}`}>
                          Editar
                        </Link>
                      </Button>
                      <DeleteQuestionButton id={row.id} label={truncate(row.body, 40)} />
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </>
  );
}
