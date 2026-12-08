import Link from "next/link";
import { STATUSES, type SuggestionStatus } from "@/lib/threads/types";
import { listHref } from "@/lib/threads/url";

const BASE =
  "inline-flex h-9 items-center rounded-md border px-3 text-sm font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring";
const ACTIVE = `${BASE} border-primary bg-primary/10 text-foreground`;
const IDLE = `${BASE} border-border text-muted-foreground hover:bg-muted hover:text-foreground`;

// Enlaces para filtrar las sugerencias por estado.
export function StatusFilter({ basePath, status }: { basePath: string; status: SuggestionStatus | undefined }) {
  return (
    <nav aria-label="Estados" className="flex flex-wrap gap-2">
      <Link href={listHref(basePath, {})} aria-current={status ? undefined : "page"} className={status ? IDLE : ACTIVE}>
        Todas
      </Link>
      {STATUSES.map((s) => (
        <Link
          key={s.id}
          href={listHref(basePath, { status: s.id })}
          aria-current={status === s.id ? "page" : undefined}
          className={status === s.id ? ACTIVE : IDLE}
        >
          {s.label}
        </Link>
      ))}
    </nav>
  );
}
