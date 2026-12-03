"use client";

import { useId, useState, useTransition } from "react";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { reportContent } from "@/lib/reports/actions";
import { REPORT_REASONS } from "@/lib/reports/reasons";
import type { ReportReason, ReportTargetType } from "@/lib/reports/types";

type Props = {
  targetType: ReportTargetType;
  targetId: string;
  // Se llama al enviar bien o al cancelar; sent indica si el reporte se envió.
  onDone: (sent: boolean) => void;
};

export function ReportForm({ targetType, targetId, onDone }: Props) {
  const uid = useId();
  const [reason, setReason] = useState<ReportReason | "">("");
  const [details, setDetails] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!reason) {
      setError("Elegí un motivo.");
      return;
    }
    setError(null);
    startTransition(async () => {
      const result = await reportContent({ target_type: targetType, target_id: targetId, reason, details });
      if (result.ok) onDone(true);
      else setError(result.error);
    });
  }

  return (
    <form onSubmit={onSubmit} className="mt-3 flex max-w-md flex-col gap-3 rounded-lg border border-border p-3">
      <fieldset className="flex flex-col gap-2">
        <legend className="text-sm font-medium">¿Qué pasa con este contenido?</legend>
        {REPORT_REASONS.map((r) => (
          <label key={r.id} className="flex cursor-pointer items-center gap-2 text-sm">
            <input
              type="radio"
              name={`reason-${uid}`}
              value={r.id}
              checked={reason === r.id}
              onChange={() => setReason(r.id)}
              className="size-4 cursor-pointer accent-[var(--primary)]"
            />
            {r.label}
          </label>
        ))}
      </fieldset>

      <div className="flex flex-col gap-1.5">
        <Label htmlFor={`details-${uid}`}>Detalle (opcional)</Label>
        <Textarea
          id={`details-${uid}`}
          value={details}
          onChange={(e) => setDetails(e.target.value)}
          rows={3}
          maxLength={500}
        />
      </div>

      {error && (
        <p role="alert" className="text-sm text-destructive">
          {error}
        </p>
      )}

      <div className="flex gap-2">
        <Button type="submit" size="sm" disabled={pending}>
          {pending ? "Enviando…" : "Enviar reporte"}
        </Button>
        <Button type="button" size="sm" variant="ghost" disabled={pending} onClick={() => onDone(false)}>
          Cancelar
        </Button>
      </div>
    </form>
  );
}
