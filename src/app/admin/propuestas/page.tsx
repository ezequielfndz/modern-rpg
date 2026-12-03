import Link from "next/link";
import { Suspense } from "react";
import { ProposalReviewCard } from "@/components/admin/proposal-review-card";
import { coverUrl } from "@/lib/games/cover";
import { listPendingProposals } from "@/lib/proposals/queries";

// El guardián de /admin (layout) ya exige ser admin; la consulta lo vuelve a exigir.
export default function AdminProposalsPage() {
  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="font-display text-3xl font-bold">Propuestas pendientes</h1>
        <Link href="/admin/juegos" className="text-sm text-primary underline underline-offset-4">
          Volver a juegos
        </Link>
      </div>
      <Suspense fallback={<p className="mt-6 text-muted-foreground">Cargando propuestas…</p>}>
        <PendingList />
      </Suspense>
    </>
  );
}

async function PendingList() {
  const proposals = await listPendingProposals();

  if (proposals.length === 0) {
    return <p className="mt-6 text-muted-foreground">No hay propuestas pendientes.</p>;
  }

  return (
    <ul className="mt-6 flex max-w-4xl flex-col gap-5">
      {proposals.map((p) => (
        <ProposalReviewCard key={p.id} proposal={p} coverSrc={coverUrl(p.cover_path)} />
      ))}
    </ul>
  );
}
