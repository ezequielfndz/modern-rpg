import { CATEGORIES, STATUSES, type SuggestionStatus, type ThreadCategory } from "./types";

export type ListFilters = {
  category?: ThreadCategory;
  status?: SuggestionStatus;
  gameSlug?: string;
  page?: number;
};

// Arma la dirección de una lista con sus filtros (sin los que no hay; la página 1 no se escribe).
export function listHref(basePath: string, filters: ListFilters): string {
  const query = new URLSearchParams();
  if (filters.category) query.set("categoria", filters.category);
  if (filters.status) query.set("estado", filters.status);
  if (filters.gameSlug) query.set("juego", filters.gameSlug);
  if (filters.page && filters.page > 1) query.set("pagina", String(filters.page));
  const text = query.toString();
  return text ? `${basePath}?${text}` : basePath;
}

const first = (value: string | string[] | undefined): string => (Array.isArray(value) ? value[0] : value) ?? "";

// Lee los parámetros de la dirección; lo desconocido o mal formado se descarta.
export function parseListParams(params: Record<string, string | string[] | undefined>): Required<Pick<ListFilters, "page">> & Omit<ListFilters, "page"> {
  const result: Required<Pick<ListFilters, "page">> & Omit<ListFilters, "page"> = { page: 1 };

  const category = CATEGORIES.find((c) => c.id === first(params.categoria));
  if (category) result.category = category.id;

  const status = STATUSES.find((s) => s.id === first(params.estado));
  if (status) result.status = status.id;

  const game = first(params.juego);
  if (/^[a-z0-9-]{1,80}$/.test(game)) result.gameSlug = game;

  const page = Number(first(params.pagina));
  if (Number.isInteger(page) && page >= 1 && page <= 10000) result.page = page;

  return result;
}
