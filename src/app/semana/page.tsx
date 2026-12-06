import type { Metadata } from "next";
import { connection } from "next/server";
import { Suspense } from "react";
import { CandidateList } from "@/components/votes/candidate-list";
import { WinnerHistory } from "@/components/votes/winner-history";
import { getCurrentUser } from "@/lib/auth/session";
import { awardBadges } from "@/lib/badges/queries";
import { getMyVote, listWeekCandidates, listWinners } from "@/lib/votes/queries";

export const metadata: Metadata = {
  title: "Reseña de la semana | Modern RPG",
  description: "Cada semana la comunidad vota la mejor reseña. Mirá las que compiten y las ganadoras anteriores.",
};

export default function WeekPage() {
  return (
    <section className="mx-auto w-full max-w-4xl px-4 py-10">
      <h1 className="font-display text-3xl font-bold sm:text-4xl">Reseña de la semana</h1>
      <p className="mt-3 max-w-2xl text-muted-foreground">
        Cada semana, de lunes a domingo, la comunidad elige la mejor reseña. Tenés un voto por semana, es
        definitivo y no vale votar la tuya. Los votos se muestran cuando la semana cierra; si hay empate gana la
        reseña más antigua.
      </p>
      <Suspense fallback={<p className="mt-8 text-muted-foreground">Cargando…</p>}>
        <WeekContent />
      </Suspense>
    </section>
  );
}

async function WeekContent() {
  await connection();
  // Las insignias de reseña de la semana se reparten al abrir esta página (repetible, nunca rompe).
  await awardBadges();
  const user = await getCurrentUser();
  const [candidates, myVote, winners] = await Promise.all([listWeekCandidates(), getMyVote(), listWinners(12)]);

  return (
    <>
      <section aria-labelledby="esta-semana" className="mt-10">
        <h2 id="esta-semana" className="font-display text-2xl font-bold">
          Esta semana
        </h2>
        <p className="mt-1 text-sm text-muted-foreground">Cierra el domingo a las 23:59 (hora de Argentina).</p>
        <div className="mt-4">
          <CandidateList candidates={candidates} currentUserId={user?.id ?? null} myVoteId={myVote?.review_id ?? null} />
        </div>
      </section>

      <section aria-labelledby="ganadoras" className="mt-12">
        <h2 id="ganadoras" className="font-display text-2xl font-bold">
          Ganadoras anteriores
        </h2>
        <div className="mt-4">
          <WinnerHistory winners={winners} />
        </div>
      </section>
    </>
  );
}
