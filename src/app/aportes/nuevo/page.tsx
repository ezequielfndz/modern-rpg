import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";
import { ArcaneBackdrop } from "@/components/decor/arcane-backdrop";
import { ProposalForm } from "@/components/proposals/proposal-form";
import { getCurrentUser } from "@/lib/auth/session";
import { proposeGame } from "@/lib/proposals/actions";

export const metadata: Metadata = {
  title: "Proponer un juego | Modern RPG",
  robots: { index: false },
};

export default function NewProposalPage() {
  return (
    <div className="relative mx-auto w-full max-w-6xl overflow-x-clip px-4 py-10">
      <ArcaneBackdrop className="top-24 -right-48 w-[52rem]" />
      <Suspense fallback={<p className="text-muted-foreground">Cargando…</p>}>
        <NewProposal />
      </Suspense>
    </div>
  );
}

async function NewProposal() {
  await connection();
  const user = await getCurrentUser();
  if (!user) redirect(`/login?next=${encodeURIComponent("/aportes/nuevo")}`);

  return (
    <>
      <h1 className="font-display text-3xl font-bold">Proponer un juego</h1>
      <p className="mt-2 text-muted-foreground">
        Completá la ficha. Si es aprobado, el juego aparece en el sitio con tu nombre como autor de la propuesta.
      </p>
      <div className="mt-6">
        <ProposalForm action={proposeGame} submitLabel="Enviar propuesta" />
      </div>
    </>
  );
}
