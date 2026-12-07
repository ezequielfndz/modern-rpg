import Link from "next/link";
import { CATEGORIES } from "@/lib/threads/types";
import { listHref, type ListFilters } from "@/lib/threads/url";

const BASE =
  "inline-flex h-9 items-center rounded-md border px-3 text-sm font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring";
const ACTIVE = `${BASE} border-primary bg-primary/10 text-foreground`;
const IDLE = `${BASE} border-border text-muted-foreground hover:bg-muted hover:text-foreground`;

// Enlaces para filtrar por categoría (conservan el juego elegido) y, si hay juego, un chip para quitarlo.
export function CategoryFilter({
  basePath,
  filters,
  gameTitle,
}: {
  basePath: string;
  filters: Omit<ListFilters, "page">;
  gameTitle?: string;
}) {
  const keep = { gameSlug: filters.gameSlug };

  return (
    <div className="flex flex-col gap-3">
      <nav aria-label="Categorías" className="flex flex-wrap gap-2">
        <Link
          href={listHref(basePath, keep)}
          aria-current={filters.category ? undefined : "page"}
          className={filters.category ? IDLE : ACTIVE}
        >
          Todas
        </Link>
        {CATEGORIES.map((category) => (
          <Link
            key={category.id}
            href={listHref(basePath, { ...keep, category: category.id })}
            aria-current={filters.category === category.id ? "page" : undefined}
            className={filters.category === category.id ? ACTIVE : IDLE}
          >
            {category.label}
          </Link>
        ))}
      </nav>
      {filters.gameSlug && (
        <p className="flex flex-wrap items-center gap-2 text-sm">
          <span className="rounded-md border border-border px-2 py-1">Juego: {gameTitle ?? filters.gameSlug}</span>
          <Link
            href={listHref(basePath, { category: filters.category })}
            className="text-muted-foreground underline underline-offset-4 hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
          >
            Quitar juego
          </Link>
        </p>
      )}
    </div>
  );
}
