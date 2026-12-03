import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";
import { ArcaneBackdrop } from "@/components/decor/arcane-backdrop";
import { ProposalForm } from "@/components/proposals/proposal-form";
import { getCurrentUser } from "@/lib/auth/session";
import { coverUrl } from "@/lib/games/cover";
import { updateProposal } from "@/lib/proposals/actions";
import { listMyProposals } from "@/lib/proposals/queries";

export const metadata: Metadata = {
  title: "Corregir propuesta | Modern RPG",
  robots: { index: false },
};

export default function EditProposalPage({ params }: PageProps<"/aportes/[id]/editar">) {
  return (
    <div className="relative mx-auto w-full max-w-6xl overflow-x-clip px-4 py-10">
      <ArcaneBackdrop className="top-24 -right-48 w-[52rem]" />
      <Suspense fallback={<p className="text-muted-foreground">Cargando…</p>}>
        <EditProposal params={params} />
      </Suspense>
    </div>
  );
}

async function EditProposal({ params }: { params: PageProps<"/aportes/[id]/editar">["params"] }) {
  await connection();
  const { id } = await params;
  const user = await getCurrentUser();
  if (!user) redirect(`/login?next=${encodeURIComponent(`/aportes/${id}/editar`)}`);

  // Solo las propias; una propuesta ya publicada deja de ser editable.
  const proposal = (await listMyProposals()).find((p) => p.id === id);
  if (!proposal || proposal.status === "published") notFound();

  return (
    <>
      <h1 className="font-display text-3xl font-bold">
        {proposal.status === "rejected" ? "Corregir propuesta" : "Editar propuesta"}
      </h1>
      {proposal.status === "rejected" && proposal.rejection_reason && (
        <p className="mt-3 max-w-2xl rounded-md border border-destructive/40 p-3 text-sm">
          <span className="font-medium">Motivo del rechazo: </span>
          {proposal.rejection_reason}
        </p>
      )}
      <div className="mt-6">
        <ProposalForm
          action={updateProposal.bind(null, proposal.id)}
          submitLabel={proposal.status === "rejected" ? "Reenviar propuesta" : "Guardar cambios"}
          proposal={proposal}
          coverUrl={coverUrl(proposal.cover_path)}
        />
      </div>
    </>
  );
}
