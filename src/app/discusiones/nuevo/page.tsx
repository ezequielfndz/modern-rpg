import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";
import { ArcaneBackdrop } from "@/components/decor/arcane-backdrop";
import { ThreadForm } from "@/components/threads/thread-form";
import { getCurrentUser } from "@/lib/auth/session";
import { listGames } from "@/lib/games/queries";

export const metadata: Metadata = {
  title: "Nueva discusión | Modern RPG",
  robots: { index: false },
};

export default function NewThreadPage({ searchParams }: PageProps<"/discusiones/nuevo">) {
  return (
    <section className="relative overflow-x-clip mx-auto w-full max-w-3xl px-4 py-10">
      <ArcaneBackdrop className="top-16 -right-48 w-[52rem]" />
      <h1 className="font-display text-3xl font-bold">Nueva discusión</h1>
      <p className="mt-2 max-w-prose text-muted-foreground">
        Preguntá, compartí un consejo o una guía, o abrí un debate sobre videojuegos.
      </p>
      <Suspense fallback={<p className="mt-6 text-muted-foreground">Cargando…</p>}>
        <NewThread searchParams={searchParams} />
      </Suspense>
    </section>
  );
}

// Lee la sesión, así que va dentro de un <Suspense>. Sin sesión lleva a /login y vuelve acá (con el juego, si venía de uno).
async function NewThread({ searchParams }: { searchParams: PageProps<"/discusiones/nuevo">["searchParams"] }) {
  await connection();
  const params = await searchParams;
  const raw = Array.isArray(params.juego) ? params.juego[0] : params.juego;
  const slug = raw && /^[a-z0-9-]{1,80}$/.test(raw) ? raw : undefined;

  const user = await getCurrentUser();
  if (!user) redirect(`/login?next=${encodeURIComponent(slug ? `/discusiones/nuevo?juego=${slug}` : "/discusiones/nuevo")}`);

  const games = await listGames();
  const defaultGameId = slug ? games.find((g) => g.slug === slug)?.id : undefined;

  return (
    <div className="mt-6">
      <ThreadForm kind="discusion" games={games.map((g) => ({ id: g.id, title: g.title }))} defaultGameId={defaultGameId} />
    </div>
  );
}
