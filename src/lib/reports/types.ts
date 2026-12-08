import type { ModerationTarget } from "@/lib/threads/types";

export type ReportTargetType = "game" | "review" | "thread" | "reply";
export type ReportReason = "ilegal" | "sexual" | "spam" | "derechos" | "otro";

// Resultado de reportContent, resolveReport y dismissReport.
export type ReportResult = { ok: true } | { ok: false; error: string };

// Un reporte abierto en el panel de administración. target es null si el contenido ya se borró.
export type OpenReport = {
  id: string;
  target_type: ReportTargetType;
  target_id: string;
  reason: ReportReason;
  details: string | null;
  created_at: string;
  reporter: { username: string } | null;
  // moderation solo viene en hilos y respuestas: es lo que la administración puede ocultar o cerrar.
  target: { title: string; href: string; excerpt: string | null; moderation?: ModerationTarget } | null;
};
