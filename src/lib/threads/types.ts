export type ThreadKind = "discusion" | "sugerencia";
export type ThreadCategory = "general" | "pregunta" | "guia";
export type SuggestionStatus = "pendiente" | "en_estudio" | "hecha" | "descartada";

export const CATEGORIES: ReadonlyArray<{ id: ThreadCategory; label: string }> = [
  { id: "general", label: "General" },
  { id: "pregunta", label: "Preguntas" },
  { id: "guia", label: "Guías y consejos" },
];

export const STATUSES: ReadonlyArray<{ id: SuggestionStatus; label: string }> = [
  { id: "pendiente", label: "Pendiente" },
  { id: "en_estudio", label: "En estudio" },
  { id: "hecha", label: "Hecha" },
  { id: "descartada", label: "Descartada" },
];

// Hilos por página en las listas.
export const PAGE_SIZE = 20;
// Respuestas que se muestran por hilo en esta fase.
export const MAX_REPLIES = 100;

export type Author = { username: string; display_name: string | null };

export type ThreadSummary = {
  id: string;
  kind: ThreadKind;
  category: ThreadCategory | null;
  status: SuggestionStatus | null;
  title: string;
  spoiler: boolean;
  closed: boolean;
  hidden: boolean;
  created_at: string;
  last_activity_at: string;
  author: Author | null;
  game: { slug: string; title: string } | null;
  // Respuestas visibles (la base no cuenta las ocultas a quien no es administrador).
  reply_count: number;
};

export type ThreadDetail = ThreadSummary & { body: string; author_id: string };

export type Reply = {
  id: string;
  thread_id: string;
  author_id: string;
  body: string;
  spoiler: boolean;
  hidden: boolean;
  created_at: string;
  author: { username: string } | null;
};

export type ThreadResult = { ok: true; id: string } | { ok: false; error: string };
export type ActionResult = { ok: true } | { ok: false; error: string };

// Qué se modera y en qué estado está ahora (para ofrecer ocultar o mostrar, cerrar o reabrir).
export type ModerationTarget =
  | { kind: "thread"; id: string; hidden: boolean; closed: boolean }
  | { kind: "reply"; id: string; hidden: boolean };
