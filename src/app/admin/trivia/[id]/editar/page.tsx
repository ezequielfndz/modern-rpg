import { notFound } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";
import { QuestionForm } from "@/components/trivia/question-form";
import { updateQuestion } from "@/lib/trivia/admin-actions";
import { getAdminQuestion, listGameOptions } from "@/lib/trivia/admin-queries";

export default function EditQuestionPage({ params }: PageProps<"/admin/trivia/[id]/editar">) {
  return (
    <>
      <h1 className="font-display text-3xl font-bold">Editar pregunta</h1>
      <div className="mt-8">
        <Suspense fallback={<p className="text-muted-foreground">Cargando…</p>}>
          <EditQuestion params={params} />
        </Suspense>
      </div>
    </>
  );
}

async function EditQuestion({ params }: { params: PageProps<"/admin/trivia/[id]/editar">["params"] }) {
  await connection();
  const { id } = await params;
  const [question, games] = await Promise.all([getAdminQuestion(id), listGameOptions()]);
  if (!question) notFound();

  return <QuestionForm action={updateQuestion.bind(null, question.id)} submitLabel="Guardar cambios" games={games} question={question} />;
}
