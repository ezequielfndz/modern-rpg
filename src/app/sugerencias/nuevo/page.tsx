import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";
import { ArcaneBackdrop } from "@/components/decor/arcane-backdrop";
import { ThreadForm } from "@/components/threads/thread-form";
import { getCurrentUser } from "@/lib/auth/session";

export const metadata: Metadata = {
  title: "Nueva sugerencia | Modern RPG",
  robots: { index: false },
};

export default function NewSuggestionPage() {
  return (
    <section className="relative overflow-x-clip mx-auto w-full max-w-3xl px-4 py-10">
      <ArcaneBackdrop className="top-16 -right-48 w-[52rem]" />
      <h1 className="font-display text-3xl font-bold">Nueva sugerencia</h1>
      <p className="mt-2 max-w-prose text-muted-foreground">
        Contanos qué mejorarías de Modern RPG. Una idea por sugerencia, con el problema que resolvería.
      </p>
      <Suspense fallback={<p className="mt-6 text-muted-foreground">Cargando…</p>}>
        <NewSuggestion />
      </Suspense>
    </section>
  );
}

// Lee la sesión, así que va dentro de un <Suspense>. Sin sesión lleva a /login y vuelve acá.
async function NewSuggestion() {
  await connection();
  const user = await getCurrentUser();
  if (!user) redirect(`/login?next=${encodeURIComponent("/sugerencias/nuevo")}`);

  return (
    <div className="mt-6">
      <ThreadForm kind="sugerencia" />
    </div>
  );
}
