"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { deleteReply, deleteThread } from "@/lib/threads/actions";
import type { ActionResult, ThreadKind } from "@/lib/threads/types";

const BUTTON =
  "inline-flex h-8 cursor-pointer items-center rounded-md px-2.5 text-sm font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring";

// Borrado en dos pasos: primero se pide confirmación, para no borrar de un toque sin querer.
function ConfirmDelete({ label, run, onDone }: { label: string; run: () => Promise<ActionResult>; onDone: () => void }) {
  const [asking, setAsking] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  if (!asking) {
    return (
      <button type="button" onClick={() => setAsking(true)} className={`${BUTTON} text-muted-foreground hover:text-destructive`}>
        {label}
      </button>
    );
  }

  return (
    <span role="group" aria-label="Confirmar borrado" className="inline-flex flex-wrap items-center gap-2 text-sm">
      <span>¿Seguro? No se puede deshacer.</span>
      <button
        type="button"
        disabled={pending}
        onClick={() =>
          startTransition(async () => {
            const result = await run();
            if (result.ok) onDone();
            else setError(result.error);
          })
        }
        className={`${BUTTON} border border-destructive text-destructive hover:bg-destructive/10`}
      >
        {pending ? "Borrando…" : "Sí, borrar"}
      </button>
      <button type="button" disabled={pending} onClick={() => setAsking(false)} className={`${BUTTON} text-muted-foreground hover:text-foreground`}>
        Cancelar
      </button>
      {error && (
        <span role="alert" className="text-destructive">
          {error}
        </span>
      )}
    </span>
  );
}

export function DeleteThreadButton({ id, kind }: { id: string; kind: ThreadKind }) {
  const router = useRouter();
  return (
    <ConfirmDelete
      label="Borrar hilo"
      run={() => deleteThread(id)}
      onDone={() => router.push(kind === "sugerencia" ? "/sugerencias" : "/discusiones")}
    />
  );
}

export function DeleteReplyButton({ id }: { id: string }) {
  const router = useRouter();
  return <ConfirmDelete label="Borrar" run={() => deleteReply(id)} onDone={() => router.refresh()} />;
}
