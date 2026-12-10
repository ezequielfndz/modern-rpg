"use client";

import Link from "next/link";
import { Button } from "@/components/ui/button";

// Cualquier falla inesperada de una página llega acá: un aviso con salida, en vez de una pantalla negra.
export default function ErrorPage({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <main id="contenido" className="mx-auto flex max-w-xl flex-col items-start gap-4 px-4 py-16">
      <h1 className="text-2xl font-semibold">Algo salió mal</h1>
      <p className="text-muted-foreground">
        No pudimos mostrar esta página. Probá de nuevo; si sigue fallando, volvé al inicio.
      </p>
      <div className="flex gap-3">
        <Button type="button" onClick={() => reset()}>
          Reintentar
        </Button>
        <Link href="/" className="inline-flex items-center text-primary underline underline-offset-4">
          Ir al inicio
        </Link>
      </div>
    </main>
  );
}
