"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { castVote } from "@/lib/votes/actions";

const BUTTON =
  "inline-flex h-8 cursor-pointer items-center rounded-md px-2.5 text-sm font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring disabled:cursor-not-allowed disabled:opacity-60";

// El voto es definitivo, así que pide una confirmación antes de enviarlo.
export function VoteButton({ reviewId }: { reviewId: string }) {
  const router = useRouter();
  const [confirming, setConfirming] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  function vote() {
    setError(null);
    startTransition(async () => {
      const result = await castVote(reviewId);
      if (result.ok) {
        router.refresh();
      } else {
        setError(result.error);
        setConfirming(false);
      }
    });
  }

  if (!confirming) {
    return (
      <div>
        <button
          type="button"
          onClick={() => setConfirming(true)}
          className={`${BUTTON} border border-border hover:bg-muted`}
        >
          Votar esta reseña
        </button>
        {error && (
          <p role="alert" className="mt-2 text-sm text-destructive">
            {error}
          </p>
        )}
      </div>
    );
  }

  return (
    <div className="flex flex-wrap items-center gap-2">
      <p className="text-sm text-muted-foreground">Tenés un solo voto por semana y es definitivo. ¿Confirmás?</p>
      <button type="button" onClick={vote} disabled={pending} className={`${BUTTON} bg-primary text-primary-foreground hover:opacity-90`}>
        {pending ? "Votando…" : "Sí, votar"}
      </button>
      <button type="button" onClick={() => setConfirming(false)} disabled={pending} className={`${BUTTON} text-muted-foreground hover:text-foreground`}>
        Cancelar
      </button>
    </div>
  );
}
