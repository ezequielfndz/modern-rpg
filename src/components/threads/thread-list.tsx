import Link from "next/link";
import type { ReactNode } from "react";
import { listHref, type ListFilters } from "@/lib/threads/url";
import type { ThreadSummary } from "@/lib/threads/types";
import { ThreadCard } from "./thread-card";

const PAGE_LINK =
  "inline-flex h-9 items-center rounded-md border border-border px-3 text-sm font-medium transition-colors hover:bg-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring";

export function ThreadList({
  threads,
  hasMore,
  page,
  basePath,
  filters,
  emptyMessage,
  renderFooter,
}: {
  threads: ThreadSummary[];
  hasMore: boolean;
  page: number;
  basePath: string;
  // Filtros activos: se conservan al cambiar de página.
  filters: Omit<ListFilters, "page">;
  emptyMessage: string;
  // Pie opcional de cada tarjeta (por ejemplo, el control de estado para la administración).
  renderFooter?: (thread: ThreadSummary) => ReactNode;
}) {
  if (threads.length === 0) return <p className="mt-4">{emptyMessage}</p>;

  return (
    <>
      <ul className="mt-4 flex flex-col gap-4">
        {threads.map((thread) => (
          <li key={thread.id}>
            <ThreadCard thread={thread} footer={renderFooter?.(thread)} />
          </li>
        ))}
      </ul>
      {(page > 1 || hasMore) && (
        <nav aria-label="Paginación" className="mt-6 flex items-center justify-between gap-3">
          {page > 1 ? (
            <Link href={listHref(basePath, { ...filters, page: page - 1 })} className={PAGE_LINK}>
              ← Anteriores
            </Link>
          ) : (
            <span />
          )}
          {hasMore && (
            <Link href={listHref(basePath, { ...filters, page: page + 1 })} className={PAGE_LINK}>
              Siguientes →
            </Link>
          )}
        </nav>
      )}
    </>
  );
}
