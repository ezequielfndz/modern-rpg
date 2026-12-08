import type { Metadata } from "next";
import { connection } from "next/server";
import Link from "next/link";
import { Suspense } from "react";
import { ArcaneBackdrop } from "@/components/decor/arcane-backdrop";
import { StatusControl } from "@/components/threads/status-control";
import { StatusFilter } from "@/components/threads/status-filter";
import { ThreadList } from "@/components/threads/thread-list";
import { getCurrentUser } from "@/lib/auth/session";
import { listThreads } from "@/lib/threads/queries";
import { parseListParams } from "@/lib/threads/url";

export const metadata: Metadata = {
  title: "Sugerencias | Modern RPG",
  description: "Ideas para mejorar Modern RPG, con el estado en que está cada una.",
  alternates: { canonical: "/sugerencias" },
  // Hasta que la moderación esté probada, no se indexa.
  robots: { index: false },
};

const LINK =
  "text-primary underline underline-offset-4 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring";

export default function SuggestionsPage({ searchParams }: PageProps<"/sugerencias">) {
  return (
    <section className="relative overflow-x-clip mx-auto w-full max-w-4xl px-4 py-10">
      <ArcaneBackdrop className="top-40 -right-48 w-[58rem]" />
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="font-display text-3xl font-bold">Sugerencias</h1>
        <Link
          href="/sugerencias/nuevo"
          className="inline-flex h-10 items-center rounded-md bg-primary px-4 text-sm font-semibold text-primary-foreground transition-opacity hover:opacity-90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
        >
          Nueva sugerencia
        </Link>
      </div>
      <p className="mt-2 max-w-prose text-muted-foreground">
        Ideas para mejorar Modern RPG: funciones nuevas, juegos que faltan o cosas que no andan bien. Cada una muestra en qué
        estado está.
      </p>
      <p className="mt-2 text-sm text-muted-foreground">
        ¿Querés charlar o preguntar algo?{" "}
        <Link href="/discusiones" className={LINK}>
          Ver las discusiones
        </Link>
        .
      </p>
      <Suspense fallback={<p className="mt-6 text-muted-foreground">Cargando sugerencias…</p>}>
        <Suggestions searchParams={searchParams} />
      </Suspense>
    </section>
  );
}

async function Suggestions({ searchParams }: { searchParams: PageProps<"/sugerencias">["searchParams"] }) {
  await connection();
  const { page, status } = parseListParams(await searchParams);
  const [{ threads, hasMore }, user] = await Promise.all([
    listThreads({ kind: "sugerencia", status, page }),
    getCurrentUser(),
  ]);
  const isAdmin = user?.role === "admin";

  return (
    <>
      <div className="mt-6">
        <StatusFilter basePath="/sugerencias" status={status} />
      </div>
      <ThreadList
        threads={threads}
        hasMore={hasMore}
        page={page}
        basePath="/sugerencias"
        filters={{ status }}
        emptyMessage={status ? "No hay sugerencias con ese estado." : "Todavía no hay sugerencias."}
        // Solo la administración ve el control; el resto ve el estado como texto en la etiqueta.
        renderFooter={
          isAdmin
            ? (thread) => (thread.status ? <StatusControl threadId={thread.id} current={thread.status} /> : null)
            : undefined
        }
      />
    </>
  );
}
