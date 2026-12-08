"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { setReplyHidden, setThreadClosed, setThreadHidden } from "@/lib/threads/moderation";
import type { ActionResult, ModerationTarget } from "@/lib/threads/types";

const BUTTON =
  "inline-flex h-8 cursor-pointer items-center rounded-md border border-border px-2.5 text-sm font-medium text-muted-foreground transition-colors hover:bg-muted hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring disabled:cursor-default disabled:opacity-60";

// Botones de moderación para la administración. Ocultar y cerrar se pueden deshacer, por eso no piden confirmación.
export function ModerationButtons({ target }: { target: ModerationTarget }) {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  function run(action: () => Promise<ActionResult>) {
    setError(null);
    startTransition(async () => {
      const result = await action();
      if (result.ok) router.refresh();
      else setError(result.error);
    });
  }

  const isThread = target.kind === "thread";
  const noun = isThread ? "hilo" : "respuesta";

  return (
    <span className="inline-flex flex-wrap items-center gap-2">
      <button
        type="button"
        disabled={pending}
        onClick={() => run(() => (isThread ? setThreadHidden(target.id, !target.hidden) : setReplyHidden(target.id, !target.hidden)))}
        className={BUTTON}
      >
        {target.hidden ? `Mostrar ${noun}` : `Ocultar ${noun}`}
      </button>
      {target.kind === "thread" && (
        <button type="button" disabled={pending} onClick={() => run(() => setThreadClosed(target.id, !target.closed))} className={BUTTON}>
          {target.closed ? "Reabrir hilo" : "Cerrar hilo"}
        </button>
      )}
      <span aria-live="polite" className="text-sm text-destructive">
        {error}
      </span>
    </span>
  );
}
