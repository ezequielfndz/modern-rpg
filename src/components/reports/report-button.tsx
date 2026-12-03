"use client";

import { useState } from "react";
import type { ReportTargetType } from "@/lib/reports/types";
import { ReportForm } from "./report-form";

type Props = { targetType: ReportTargetType; targetId: string; label?: string };

export function ReportButton({ targetType, targetId, label = "Reportar" }: Props) {
  const [open, setOpen] = useState(false);
  const [sent, setSent] = useState(false);

  if (sent) {
    return (
      <p role="status" className="text-sm text-muted-foreground">
        Gracias, lo vamos a revisar.
      </p>
    );
  }

  return (
    <div>
      <button
        type="button"
        aria-expanded={open}
        onClick={() => setOpen((v) => !v)}
        className="inline-flex h-8 cursor-pointer items-center rounded-md px-2.5 text-sm font-medium text-muted-foreground transition-colors hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
      >
        {label}
      </button>
      {open && (
        <ReportForm
          targetType={targetType}
          targetId={targetId}
          onDone={(wasSent) => {
            setSent(wasSent);
            setOpen(false);
          }}
        />
      )}
    </div>
  );
}
