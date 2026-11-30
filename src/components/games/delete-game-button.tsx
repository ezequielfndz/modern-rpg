"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { Button } from "@/components/ui/button";
import { deleteGame } from "@/lib/games/actions";

// Borrar pide una segunda confirmación en el mismo lugar, sin abrir ventanas aparte.
export function DeleteGameButton({ id, title }: { id: string; title: string }) {
  const router = useRouter();
  const [confirming, setConfirming] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  function confirmDelete() {
    setError(null);
    startTransition(async () => {
      const result = await deleteGame(id);
      if (!result.ok) {
        setError(result.error);
        return;
      }
      setConfirming(false);
      router.refresh();
    });
  }

  if (!confirming) {
    return (
      <Button
        type="button"
        variant="ghost"
        size="sm"
        aria-label={`Borrar ${title}`}
        onClick={() => setConfirming(true)}
      >
        Borrar
      </Button>
    );
  }

  return (
    <span role="group" aria-label={`Confirmar borrado de ${title}`} className="inline-flex flex-wrap items-center gap-2">
      <span className="text-sm">¿Borrar este juego?</span>
      <Button type="button" variant="destructive" size="sm" disabled={pending} onClick={confirmDelete}>
        {pending ? "Borrando…" : "Sí, borrar"}
      </Button>
      <Button type="button" variant="ghost" size="sm" autoFocus disabled={pending} onClick={() => setConfirming(false)}>
        Cancelar
      </Button>
      {error && (
        <span role="alert" className="text-sm text-destructive">
          {error}
        </span>
      )}
    </span>
  );
}
