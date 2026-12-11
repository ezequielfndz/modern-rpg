import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";
import { ArcaneBackdrop } from "@/components/decor/arcane-backdrop";
import { TriviaPlayer } from "@/components/trivia/trivia-player";
import { getCurrentUser } from "@/lib/auth/session";
import { getQuestion } from "@/lib/trivia/queries";

export const metadata: Metadata = {
  title: "Jugar a la trivia | Modern RPG",
  robots: { index: false },
};

export default function PlayPage({ params }: PageProps<"/trivia/jugar/[id]">) {
  return (
    <div className="relative mx-auto w-full max-w-4xl overflow-x-clip px-4 py-10">
      <ArcaneBackdrop className="top-24 -right-48 w-[52rem]" />
      <Suspense fallback={<p className="text-muted-foreground">Cargando la pregunta…</p>}>
        <Play params={params} />
      </Suspense>
    </div>
  );
}

// Pedir la pregunta es lo que arranca su reloj en la base, así que esto no se pre-carga ni se cachea.
async function Play({ params }: { params: PageProps<"/trivia/jugar/[id]">["params"] }) {
  await connection();
  const { id } = await params;
  const user = await getCurrentUser();
  if (!user) redirect(`/login?next=${encodeURIComponent(`/trivia/jugar/${id}`)}`);

  const state = await getQuestion(id);
  if (state.status === "missing") notFound();
  if (state.status === "finished") redirect(`/trivia/resultado/${id}`);

  return <TriviaPlayer key={state.question.pos} runId={id} question={state.question} />;
}
