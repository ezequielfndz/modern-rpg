"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { approveProposal, rejectProposal } from "@/lib/proposals/moderation";
import type { PendingProposal } from "@/lib/proposals/types";

export function ProposalReviewCard({ proposal, coverSrc }: { proposal: PendingProposal; coverSrc: string | null }) {
  const router = useRouter();
  const [rejecting, setRejecting] = useState(false);
  const [reason, setReason] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  function run(action: () => ReturnType<typeof approveProposal>) {
    setError(null);
    startTransition(async () => {
      const result = await action();
      if (!result.ok) {
        setError(result.error);
        return;
      }
      router.refresh();
    });
  }

  const reasonId = `reason-${proposal.id}`;

  return (
    <li className="glass grid gap-5 rounded-xl p-5 sm:grid-cols-[10rem_1fr]">
      <div className="relative aspect-[3/4] w-40 overflow-hidden rounded-lg border border-border bg-muted">
        {coverSrc ? (
          <Image src={coverSrc} alt={`Portada propuesta de ${proposal.title}`} fill sizes="160px" className="object-cover" />
        ) : (
          <div className="flex h-full items-center justify-center p-2 text-center text-sm text-muted-foreground">
            Sin portada
          </div>
        )}
      </div>

      <div>
        <h2 className="text-xl font-semibold">{proposal.title}</h2>
        <p className="mt-1 text-sm text-muted-foreground">
          {proposal.studio} · {proposal.release_year}
        </p>
        <dl className="mt-3 grid gap-1 text-sm">
          <div className="flex gap-2">
            <dt className="text-muted-foreground">Plataformas:</dt>
            <dd>{proposal.platforms.join(", ")}</dd>
          </div>
          <div className="flex gap-2">
            <dt className="text-muted-foreground">Géneros:</dt>
            <dd>{proposal.genres.join(", ")}</dd>
          </div>
        </dl>
        {proposal.proposer && (
          <p className="mt-3 text-sm text-muted-foreground">
            Propuesto por{" "}
            <Link href={`/u/${proposal.proposer.username}`} className="text-primary underline underline-offset-4">
              @{proposal.proposer.username}
            </Link>
          </p>
        )}

        {!rejecting ? (
          <div className="mt-4 flex flex-wrap items-center gap-2">
            <Button type="button" disabled={pending} onClick={() => run(() => approveProposal(proposal.id))}>
              {pending ? "Procesando…" : "Aprobar"}
            </Button>
            <Button type="button" variant="outline" disabled={pending} onClick={() => setRejecting(true)}>
              Rechazar
            </Button>
            <Button asChild variant="ghost">
              <Link href={`/admin/juegos/${proposal.id}/editar`}>Editar ficha o portada</Link>
            </Button>
          </div>
        ) : (
          <div className="mt-4 flex max-w-lg flex-col gap-2">
            <Label htmlFor={reasonId}>Motivo del rechazo (se lo mostramos al usuario)</Label>
            <Textarea
              id={reasonId}
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              rows={3}
              maxLength={500}
              autoFocus
              aria-invalid={error ? true : undefined}
            />
            <p className="text-sm text-muted-foreground">Entre 5 y 500 caracteres.</p>
            <div className="flex flex-wrap gap-2">
              <Button
                type="button"
                variant="destructive"
                disabled={pending}
                onClick={() => run(() => rejectProposal(proposal.id, reason))}
              >
                {pending ? "Procesando…" : "Confirmar rechazo"}
              </Button>
              <Button type="button" variant="ghost" disabled={pending} onClick={() => setRejecting(false)}>
                Cancelar
              </Button>
            </div>
          </div>
        )}

        {error && (
          <p role="alert" className="mt-3 text-sm text-destructive">
            {error}
          </p>
        )}
      </div>
    </li>
  );
}
