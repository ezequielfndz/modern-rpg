import { connection } from "next/server";
import { Suspense } from "react";
import { QuestionForm } from "@/components/trivia/question-form";
import { createQuestion } from "@/lib/trivia/admin-actions";
import { listGameOptions } from "@/lib/trivia/admin-queries";

export default function NewQuestionPage() {
  return (
    <>
      <h1 className="font-display text-3xl font-bold">Agregar pregunta</h1>
      <div className="mt-8">
        <Suspense fallback={<p className="text-muted-foreground">Cargando…</p>}>
          <NewQuestion />
        </Suspense>
      </div>
    </>
  );
}

async function NewQuestion() {
  await connection();
  const games = await listGameOptions();
  return <QuestionForm action={createQuestion} submitLabel="Crear pregunta" games={games} />;
}
