import Link from "next/link";
import type { Proposal, ProposalStatus } from "@/lib/proposals/types";

const STATUS: Record<ProposalStatus, { label: string; className: string }> = {
  pending: { label: "En revisión", className: "border-border text-muted-foreground" },
  published: { label: "Publicado", className: "border-primary/50 text-primary" },
  rejected: { label: "Rechazado", className: "border-destructive/50 text-destructive" },
};

const linkClass = "text-sm text-primary underline underline-offset-4";

export function ProposalList({ proposals }: { proposals: Proposal[] }) {
  if (proposals.length === 0) {
    return (
      <div className="glass rounded-xl p-6">
        <p className="text-muted-foreground">Todavía no propusiste ningún juego.</p>
        <Link href="/aportes/nuevo" className={`${linkClass} mt-3 inline-block`}>
          Proponer el primero
        </Link>
      </div>
    );
  }

  return (
    <ul className="flex flex-col gap-4">
      {proposals.map((p) => {
        const status = STATUS[p.status];
        return (
          <li key={p.id} className="glass rounded-xl p-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2 className="text-xl font-semibold">{p.title}</h2>
              <span className={`rounded-full border px-3 py-1 text-xs font-medium ${status.className}`}>
                {status.label}
              </span>
            </div>
            <p className="mt-1 text-sm text-muted-foreground">
              {p.studio} · {p.release_year} · {p.platforms.join(", ")}
            </p>

            {p.status === "rejected" && p.rejection_reason && (
              <p className="mt-3 rounded-md border border-destructive/40 p-3 text-sm">
                <span className="font-medium">Motivo: </span>
                {p.rejection_reason}
              </p>
            )}

            <div className="mt-3 flex flex-wrap gap-4">
              {p.status === "rejected" && (
                <Link href={`/aportes/${p.id}/editar`} className={linkClass}>
                  Corregir y reenviar
                </Link>
              )}
              {p.status === "pending" && (
                <Link href={`/aportes/${p.id}/editar`} className={linkClass}>
                  Editar
                </Link>
              )}
              {p.status === "published" && (
                <Link href={`/juegos/${p.slug}`} className={linkClass}>
                  Ver en el sitio
                </Link>
              )}
            </div>
          </li>
        );
      })}
    </ul>
  );
}
