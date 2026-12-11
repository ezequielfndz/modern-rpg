import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";
import { ArcaneBackdrop } from "@/components/decor/arcane-backdrop";
import { RunResult } from "@/components/trivia/run-result";
import { getCurrentUser } from "@/lib/auth/session";
import { getRunSummary, listWeeklyRanking } from "@/lib/trivia/queries";

export const metadata: Metadata = {
  title: "Resultado de la trivia | Modern RPG",
  robots: { index: false },
};

export default function ResultPage({ params }: PageProps<"/trivia/resultado/[id]">) {
  return (
    <div className="relative mx-auto w-full max-w-4xl overflow-x-clip px-4 py-10">
      <ArcaneBackdrop className="top-24 -right-48 w-[52rem]" />
      <Suspense fallback={<p className="text-muted-foreground">Cargando tu resultado…</p>}>
        <Result params={params} />
      </Suspense>
    </div>
  );
}

async function Result({ params }: { params: PageProps<"/trivia/resultado/[id]">["params"] }) {
  await connection();
  const { id } = await params;
  const user = await getCurrentUser();
  if (!user) redirect(`/login?next=${encodeURIComponent(`/trivia/resultado/${id}`)}`);

  const summary = await getRunSummary(id);
  if (!summary) notFound();
  // Una partida a medias sigue en la pregunta en curso.
  if (!summary.finishedAt) redirect(`/trivia/jugar/${id}`);

  const ranking = await listWeeklyRanking();
  const weeklyPlace = ranking.find((row) => row.userId === user.id)?.place ?? null;

  return <RunResult summary={summary} weeklyPlace={weeklyPlace} />;
}
