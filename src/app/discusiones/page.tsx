import type { Metadata } from "next";
import { connection } from "next/server";
import Link from "next/link";
import { Suspense } from "react";
import { ArcaneBackdrop } from "@/components/decor/arcane-backdrop";
import { ThreadList } from "@/components/threads/thread-list";
import { CategoryFilter } from "@/components/threads/threads-filter";
import { listThreads } from "@/lib/threads/queries";
import { parseListParams } from "@/lib/threads/url";

export const metadata: Metadata = {
  title: "Discusiones | Modern RPG",
  description: "Preguntas, guías y debates sobre videojuegos RPG, entre quienes pasan por Modern RPG.",
  alternates: { canonical: "/discusiones" },
  // Hasta que la moderación esté probada, no se indexa.
  robots: { index: false },
};

export default function DiscussionsPage({ searchParams }: PageProps<"/discusiones">) {
  return (
    <section className="relative overflow-x-clip mx-auto w-full max-w-4xl px-4 py-10">
      <ArcaneBackdrop className="top-40 -right-48 w-[58rem]" />
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="font-display text-3xl font-bold">Discusiones</h1>
        <Link
          href="/discusiones/nuevo"
          className="inline-flex h-10 items-center rounded-md bg-primary px-4 text-sm font-semibold text-primary-foreground transition-opacity hover:opacity-90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
        >
          Nueva discusión
        </Link>
      </div>
      <p className="mt-2 max-w-prose text-muted-foreground">
        Un lugar para preguntar, compartir consejos y guías, y debatir sobre videojuegos.
      </p>
      <p className="mt-2 text-sm text-muted-foreground">
        ¿Tenés una idea para el sitio?{" "}
        <Link
          href="/sugerencias"
          className="text-primary underline underline-offset-4 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
        >
          Ver las sugerencias
        </Link>
        .
      </p>
      <Suspense fallback={<p className="mt-6 text-muted-foreground">Cargando discusiones…</p>}>
        <Discussions searchParams={searchParams} />
      </Suspense>
    </section>
  );
}

async function Discussions({ searchParams }: { searchParams: PageProps<"/discusiones">["searchParams"] }) {
  await connection();
  const { page, ...filters } = parseListParams(await searchParams);
  const { threads, hasMore } = await listThreads({ kind: "discusion", category: filters.category, gameSlug: filters.gameSlug, page });

  const gameTitle = threads.find((t) => t.game)?.game?.title;
  const filtered = Boolean(filters.category || filters.gameSlug);

  return (
    <>
      <div className="mt-6">
        <CategoryFilter basePath="/discusiones" filters={filters} gameTitle={gameTitle} />
      </div>
      <ThreadList
        threads={threads}
        hasMore={hasMore}
        page={page}
        basePath="/discusiones"
        filters={filters}
        emptyMessage={filtered ? "No hay discusiones con esos filtros." : "Todavía no hay discusiones."}
      />
    </>
  );
}
