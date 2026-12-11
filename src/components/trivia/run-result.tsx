import Link from "next/link";
import { optionLabel, pointsBreakdown } from "@/lib/trivia/play";
import type { RunAnswer, RunSummary } from "@/lib/trivia/types";

const LINK =
  "inline-flex h-10 items-center rounded-md px-4 text-sm font-medium focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring";

function answerText(answer: RunAnswer, index: number | null): string {
  if (index === null) return "Sin respuesta";
  return `${optionLabel(index)}. ${answer.options[index] ?? ""}`;
}

// El resultado de una partida terminada, con lo que pasó en cada pregunta.
export function RunResult({ summary, weeklyPlace }: { summary: RunSummary; weeklyPlace: number | null }) {
  return (
    <section aria-labelledby="resultado" className="mx-auto w-full max-w-2xl">
      <h1 id="resultado" className="font-display text-3xl font-bold">
        Tu resultado
      </h1>
      <p className="mt-4 font-display text-5xl font-bold">{summary.score} puntos</p>
      <p className="mt-2 text-muted-foreground">
        {summary.correctCount} de {summary.answers.length || 10} correctas
      </p>
      <p className="mt-2">
        {weeklyPlace !== null
          ? `Estás en el puesto ${weeklyPlace} del ranking de esta semana.`
          : "Todavía no estás entre los 20 primeros de la semana. ¡Probá de nuevo!"}
      </p>

      <div className="mt-6 flex flex-wrap gap-3">
        <Link href="/trivia" className={`${LINK} bg-primary text-primary-foreground hover:opacity-90`}>
          Jugar de nuevo
        </Link>
        <Link href="/trivia#rankings" className={`${LINK} border border-border hover:bg-muted`}>
          Ver los rankings
        </Link>
      </div>

      <h2 className="mt-10 font-display text-2xl font-bold">Pregunta por pregunta</h2>
      <ol className="mt-4 grid gap-4">
        {summary.answers.map((answer) => {
          const lines = pointsBreakdown(answer);
          return (
            <li key={answer.pos} className="rounded-lg border border-border p-4">
              <p className="font-medium">
                {answer.pos}. {answer.body}
              </p>
              <p className="mt-2 text-sm">
                <span className="font-medium">{answer.correct ? "Acertaste" : "No acertaste"}</span>
                {" · "}
                {answer.points > 0 ? `+${answer.points} puntos` : "0 puntos"}
                {lines.length > 0 && <span className="text-muted-foreground"> ({lines.join(", ")})</span>}
              </p>
              <p className="mt-1 text-sm text-muted-foreground">Tu respuesta: {answerText(answer, answer.chosen)}</p>
              {!answer.correct && (
                <p className="mt-1 text-sm text-muted-foreground">Correcta: {answerText(answer, answer.correctPos)}</p>
              )}
              {answer.explanation && <p className="mt-2 text-sm">{answer.explanation}</p>}
            </li>
          );
        })}
      </ol>
    </section>
  );
}
