import type { Metadata } from "next";
import Link from "next/link";
import { connection } from "next/server";
import { Suspense } from "react";
import { ArcaneBackdrop } from "@/components/decor/arcane-backdrop";
import { RankingList } from "@/components/trivia/ranking-list";
import { StartPanel } from "@/components/trivia/start-panel";
import { TriviaSkeleton } from "@/components/trivia/trivia-skeleton";
import { getCurrentUser } from "@/lib/auth/session";
import { withNext } from "@/lib/auth/redirect";
import { DAILY_RUNS, QUESTIONS_PER_RUN, TIME_LIMIT_SECONDS } from "@/lib/trivia/constants";
import {
  getActiveRun,
  getAvailability,
  getRunsToday,
  listTotalRanking,
  listWeeklyRanking,
} from "@/lib/trivia/queries";

export const metadata: Metadata = {
  title: "Trivia RPG | Modern RPG",
  description:
    "Respondé preguntas sobre juegos RPG, sumá puntos por acertar y por ser rápido, y subí en los rankings semanal e histórico.",
};

export default function TriviaPage() {
  return (
    <div className="relative mx-auto w-full max-w-4xl overflow-x-clip px-4 py-10">
      <ArcaneBackdrop className="top-24 -right-48 w-[52rem]" />
      <h1 className="font-display text-3xl font-bold sm:text-4xl">Trivia RPG</h1>
      <p className="mt-3 max-w-2xl text-muted-foreground">
        {QUESTIONS_PER_RUN} preguntas sobre juegos RPG, {TIME_LIMIT_SECONDS} segundos para responder cada una. Podés
        jugar {DAILY_RUNS} partidas por día.
      </p>

      <section aria-labelledby="como-se-juega" className="mt-8">
        <h2 id="como-se-juega" className="font-display text-2xl font-bold">
          Cómo se suman los puntos
        </h2>
        <ul className="mt-3 list-disc space-y-1 pl-5">
          <li>3 puntos por cada respuesta correcta.</li>
          <li>Hasta 5 puntos más por velocidad: +5 si respondés en menos de 1 segundo, un punto menos por cada segundo, y nada pasados los 5.</li>
          <li>+1 punto de racha desde la segunda correcta seguida.</li>
          <li>Si no respondés a tiempo o te equivocás, la pregunta no suma y se corta la racha.</li>
        </ul>
      </section>

      <Suspense fallback={<TriviaSkeleton />}>
        <TriviaContent />
      </Suspense>
    </div>
  );
}

// Lee la sesión y datos que cambian, así que va dentro de un <Suspense>.
async function TriviaContent() {
  await connection();
  const user = await getCurrentUser();
  const [availability, weekly, total] = await Promise.all([getAvailability(), listWeeklyRanking(), listTotalRanking()]);
  const [today, active] = user ? await Promise.all([getRunsToday(), getActiveRun()]) : [null, null];

  return (
    <>
      <section aria-labelledby="jugar" className="mt-10">
        <h2 id="jugar" className="font-display text-2xl font-bold">
          Jugar
        </h2>
        <div className="mt-4">
          {user ? (
            <StartPanel availability={availability} runsLeft={today?.left ?? DAILY_RUNS} activeRunId={active?.id ?? null} />
          ) : (
            <p>
              Para jugar tenés que{" "}
              <Link href={withNext("/login", "/trivia")} className="text-primary underline underline-offset-4">
                iniciar sesión
              </Link>
              . Los rankings se ven sin cuenta.
            </p>
          )}
        </div>
      </section>

      <section aria-labelledby="rankings-titulo" id="rankings" className="mt-12">
        <h2 id="rankings-titulo" className="font-display text-2xl font-bold">
          Rankings
        </h2>
        <div className="mt-4 grid gap-8 md:grid-cols-2">
          <RankingList
            title="Esta semana"
            headingId="ranking-semanal"
            note="La mejor partida de cada persona, de lunes a domingo (hora de Argentina)."
            rows={weekly}
            currentUserId={user?.id ?? null}
            empty="Todavía nadie jugó esta semana. ¡Sé la primera persona!"
          />
          <RankingList
            title="Histórico"
            headingId="ranking-historico"
            note="La suma de los puntos de todas las partidas."
            rows={total}
            currentUserId={user?.id ?? null}
            empty="Todavía no hay partidas terminadas."
          />
        </div>
      </section>
    </>
  );
}
