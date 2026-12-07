"use client";

import { useState } from "react";

// Tapa un texto con spoilers hasta que la persona lo pide. Mientras está tapado, el texto no está en la
// página (ni lo leen los lectores de pantalla); es una cortesía para no arruinar juegos, no un secreto.
export function SpoilerGate({ text }: { text: string }) {
  const [shown, setShown] = useState(false);

  if (shown) return <p className="whitespace-pre-line leading-7">{text}</p>;

  return (
    <div className="rounded-lg border border-dashed border-border p-4">
      <p className="text-sm text-muted-foreground">Contiene spoilers.</p>
      <button
        type="button"
        aria-expanded={false}
        onClick={() => setShown(true)}
        className="mt-2 inline-flex h-9 cursor-pointer items-center rounded-md border border-border px-3 text-sm font-medium transition-colors hover:bg-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
      >
        Mostrar spoilers
      </button>
    </div>
  );
}
