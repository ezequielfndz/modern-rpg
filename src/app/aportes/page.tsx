import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";
import { ArcaneBackdrop } from "@/components/decor/arcane-backdrop";
import { ProposalList } from "@/components/proposals/proposal-list";
import { getCurrentUser } from "@/lib/auth/session";
import { listMyProposals } from "@/lib/proposals/queries";

export const metadata: Metadata = {
  title: "Mis aportes | Modern RPG",
  robots: { index: false },
};

export default function MyProposalsPage() {
  return (
    <div className="relative mx-auto w-full max-w-6xl overflow-x-clip px-4 py-10">
      <ArcaneBackdrop className="top-24 -right-48 w-[52rem]" />
      <Suspense fallback={<p className="text-muted-foreground">Cargando tus aportes…</p>}>
        <MyProposals />
      </Suspense>
    </div>
  );
}

// Lee la sesión, así que va dentro de un <Suspense>. Sin sesión lleva a /login y vuelve acá.
async function MyProposals() {
  await connection();
  const user = await getCurrentUser();
  if (!user) redirect(`/login?next=${encodeURIComponent("/aportes")}`);

  const proposals = await listMyProposals();

  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="font-display text-3xl font-bold">Mis aportes</h1>
        <Link
          href="/aportes/nuevo"
          className="inline-flex h-10 items-center rounded-md bg-primary px-4 text-sm font-semibold text-primary-foreground transition-opacity hover:opacity-90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
        >
          Proponer un juego
        </Link>
      </div>
      <p className="mt-2 text-muted-foreground">
        Los juegos que propusiste y cómo va su revisión.
      </p>
      <div className="mt-6 max-w-3xl">
        <ProposalList proposals={proposals} />
      </div>
    </>
  );
}
