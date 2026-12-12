import { QUESTIONS_PER_RUN } from "./constants";

export type AdminQuestionRow = {
  id: string;
  body: string;
  published: boolean;
  game_id: string | null;
  game_title: string | null;
};

export type AdminQuestionDetail = {
  id: string;
  body: string;
  options: string[];
  correct_index: number;
  explanation: string | null;
  game_id: string | null;
  published: boolean;
};

export type SaveResult = { ok: true } | { ok: false; errors: Record<string, string[]> };

// Filtro de la lista: todas, las generales (sin juego) o las de un juego.
export type QuestionFilter = { kind: "all" } | { kind: "general" } | { kind: "game"; id: string };

const GUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function parseFilter(value: string | string[] | undefined): QuestionFilter {
  const raw = Array.isArray(value) ? value[0] : value;
  if (raw === "general") return { kind: "general" };
  if (raw && GUID.test(raw)) return { kind: "game", id: raw };
  return { kind: "all" };
}

export function filterQuestions(rows: AdminQuestionRow[], filter: QuestionFilter): AdminQuestionRow[] {
  if (filter.kind === "general") return rows.filter((row) => row.game_id === null);
  if (filter.kind === "game") return rows.filter((row) => row.game_id === filter.id);
  return rows;
}

// Conteos del banco de preguntas y cuántas faltan para poder jugar la mezcla.
export function summarize(rows: AdminQuestionRow[]) {
  const published = rows.filter((row) => row.published).length;
  return {
    total: rows.length,
    published,
    drafts: rows.length - published,
    missingForMix: Math.max(0, QUESTIONS_PER_RUN - published),
  };
}

export function truncate(value: string, max: number): string {
  const clean = value.replace(/\s+/g, " ").trim();
  return clean.length <= max ? clean : `${clean.slice(0, max - 1).trimEnd()}…`;
}
