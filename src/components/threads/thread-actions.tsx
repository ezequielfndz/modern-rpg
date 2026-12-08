import { ReportButton } from "@/components/reports/report-button";
import type { ThreadDetail } from "@/lib/threads/types";
import { DeleteThreadButton } from "./delete-buttons";
import { ModerationButtons } from "./moderation-buttons";

export type Viewer = { id: string; isAdmin: boolean } | null;

// Acciones del hilo según quién mira: borrar (quien lo escribió o el administrador) o reportar (el resto con sesión).
export function ThreadActions({ thread, viewer }: { thread: ThreadDetail; viewer: Viewer }) {
  if (!viewer) return null;

  const isOwn = viewer.id === thread.author_id;
  const canDelete = isOwn || viewer.isAdmin;
  const canReport = !isOwn;
  if (!canDelete && !canReport) return null;

  return (
    <div className="mt-3 flex flex-wrap items-center gap-2">
      {canDelete && <DeleteThreadButton id={thread.id} kind={thread.kind} />}
      {canReport && <ReportButton targetType="thread" targetId={thread.id} />}
      {viewer.isAdmin && <ModerationButtons target={{ kind: "thread", id: thread.id, hidden: thread.hidden, closed: thread.closed }} />}
    </div>
  );
}
