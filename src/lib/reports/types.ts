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
  target: { title: string; href: string; excerpt: string | null } | null;
};
