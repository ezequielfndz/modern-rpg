"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { startRun } from "@/lib/trivia/actions";
import { modeOptions, runsLeftText } from "@/lib/trivia/ranking";
import type { Availability } from "@/lib/trivia/types";

const BUTTON =
  "inline-flex h-10 cursor-pointer items-center rounded-md bg-primary px-4 text-sm font-medium text-primary-foreground hover:opacity-90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring disabled:cursor-not-allowed disabled:opacity-60";

// El bloque «Jugar» de la portada: retomar una partida, elegir el modo o explicar por qué no se puede jugar.
export function StartPanel({
  availability,
  runsLeft,
  activeRunId,
}: {
  availability: Availability;
  runsLeft: number;
  activeRunId: string | null;
}) {
  const router = useRouter();
  const [mode, setMode] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const options = modeOptions(availability);

  if (activeRunId) {
    return (
      <div>
        <p>Tenés una partida en curso.</p>
        {/* Sin pre-carga: pedir la pregunta es lo que arranca su reloj. */}
        <Link href={`/trivia/jugar/${activeRunId}`} prefetch={false} className={`${BUTTON} mt-3`}>
          Retomar la partida
        </Link>
      </div>
    );
  }

  if (runsLeft <= 0) {
    return <p>Ya jugaste las 3 partidas de hoy. Volvé mañana.</p>;
  }

  if (options.length === 0) {
    return <p className="text-muted-foreground">Todavía no hay suficientes preguntas para jugar. Volvé pronto.</p>;
  }

  function start(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    startTransition(async () => {
      const result = await startRun(mode || null);
      if (result.ok) {
        router.push(`/trivia/jugar/${result.runId}`);
      } else {
        setError(result.error);
      }
    });
  }

  return (
    <form onSubmit={start} className="flex flex-col gap-3">
      <label htmlFor="modo" className="text-sm font-medium">
        Modo de juego
      </label>
      <select
        id="modo"
        value={mode}
        onChange={(event) => setMode(event.target.value)}
        disabled={pending}
        className="h-10 w-full max-w-md rounded-md border border-border bg-background px-3 text-sm"
      >
        {options.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
      <p className="text-sm text-muted-foreground">{runsLeftText(runsLeft)}</p>
      <div>
        <button type="submit" disabled={pending} className={BUTTON}>
          {pending ? "Empezando…" : "Jugar"}
        </button>
      </div>
      {error && (
        <p role="alert" className="text-sm text-destructive">
          {error}
        </p>
      )}
    </form>
  );
}
