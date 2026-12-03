import type { ReportReason } from "./types";

// Motivos de reporte, en el orden en que se muestran. Coinciden con la restricción de la tabla reports.
export const REPORT_REASONS: { id: ReportReason; label: string }[] = [
  { id: "ilegal", label: "Contenido ilegal" },
  { id: "sexual", label: "Contenido sexual o inapropiado" },
  { id: "spam", label: "Spam o publicidad" },
  { id: "derechos", label: "Infringe derechos de autor" },
  { id: "otro", label: "Otro motivo" },
];

export function reasonLabel(id: ReportReason): string {
  return REPORT_REASONS.find((r) => r.id === id)?.label ?? id;
}
