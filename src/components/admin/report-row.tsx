"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { ModerationButtons } from "@/components/threads/moderation-buttons";
import { Button } from "@/components/ui/button";
import { dismissReport, resolveReport } from "@/lib/reports/moderation";
import { reasonLabel } from "@/lib/reports/reasons";
import type { OpenReport } from "@/lib/reports/types";

export function ReportRow({ report }: { report: OpenReport }) {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  function run(action: (id: string) => ReturnType<typeof resolveReport>) {
    setError(null);
    startTransition(async () => {
      const result = await action(report.id);
      if (!result.ok) {
        setError(result.error);
        return;
      }
      router.refresh();
    });
  }

  const date = new Date(report.created_at).toLocaleDateString("es-AR", {
    timeZone: "UTC",
    day: "numeric",
    month: "long",
    year: "numeric",
  });

  return (
    <li className="glass rounded-xl p-5">
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
        <span className="rounded-full border border-destructive/50 px-3 py-1 text-xs font-medium text-destructive">
          {reasonLabel(report.reason)}
        </span>
        <span className="text-sm text-muted-foreground">
          {report.reporter ? `Reportó @${report.reporter.username}` : "Reportó una cuenta borrada"} ·{" "}
          <time dateTime={report.created_at}>{date}</time>
        </span>
      </div>

      <div className="mt-3">
        {report.target ? (
          <>
            <Link href={report.target.href} className="font-medium text-primary underline underline-offset-4">
              {report.target.title}
            </Link>
            {report.target.excerpt && (
              <p className="mt-2 whitespace-pre-line rounded-md border border-border p-3 text-sm">
                {report.target.excerpt}
              </p>
            )}
            {report.target.moderation && (
              <div className="mt-3 flex flex-wrap items-center gap-2">
                {report.target.moderation.hidden && (
                  <span className="rounded-md border border-destructive px-2 py-0.5 text-xs text-destructive">
                    {report.target.moderation.kind === "thread" ? "Oculto" : "Oculta"}
                  </span>
                )}
                {report.target.moderation.kind === "thread" && report.target.moderation.closed && (
                  <span className="rounded-md border border-border px-2 py-0.5 text-xs text-muted-foreground">Cerrado</span>
                )}
                <ModerationButtons target={report.target.moderation} />
              </div>
            )}
          </>
        ) : (
          <p className="text-muted-foreground">El contenido ya no existe.</p>
        )}
      </div>

      {report.details && (
        <p className="mt-3 text-sm">
          <span className="font-medium">Detalle: </span>
          {report.details}
        </p>
      )}

      <div className="mt-4 flex flex-wrap gap-2">
        <Button type="button" disabled={pending} onClick={() => run(resolveReport)}>
          Resuelto
        </Button>
        <Button type="button" variant="outline" disabled={pending} onClick={() => run(dismissReport)}>
          Descartar
        </Button>
      </div>

      {error && (
        <p role="alert" className="mt-3 text-sm text-destructive">
          {error}
        </p>
      )}
    </li>
  );
}
