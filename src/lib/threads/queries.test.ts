import { beforeEach, describe, expect, it, vi } from "vitest";

const createClient = vi.fn();
vi.mock("@/lib/supabase/server", () => ({ createClient: () => createClient() }));

import { getThread, listGameThreads, listReplies, listThreads } from "./queries";

type Call = { select?: string; eqs: Array<[string, unknown]>; order?: unknown[]; range?: [number, number]; limit?: number };

// Cada tabla devuelve sus datos; guarda cómo se la consultó.
function fakeSupabase(tables: Record<string, unknown>) {
  const calls: Record<string, Call> = {};
  const from = vi.fn((table: string) => {
    const c: Call = (calls[table] = { eqs: [] });
    const data = tables[table] ?? [];
    const chain: Record<string, unknown> = {
      eq: (col: string, v: unknown) => (c.eqs.push([col, v]), chain),
      order: (...a: unknown[]) => ((c.order = a), chain),
      range: (a: number, b: number) => ((c.range = [a, b]), chain),
      limit: (n: number) => ((c.limit = n), chain),
      maybeSingle: async () => ({ data: Array.isArray(data) ? (data[0] ?? null) : data, error: null }),
      then: (resolve: (v: { data: unknown; error: null }) => unknown) => resolve({ data, error: null }),
    };
    return { select: (cols: string) => ((c.select = cols), chain) };
  });
  createClient.mockResolvedValue({ from });
  return { calls, from };
}

const THREAD = "e0000000-0000-0000-0000-000000000001";

const row = (id: string, extra = {}) => ({
  id,
  author_id: "u1",
  kind: "discusion",
  category: "guia",
  game_id: null,
  title: "Guía de inicio",
  body: "Un texto de más de diez caracteres.",
  spoiler: false,
  status: null,
  closed: false,
  hidden: false,
  created_at: "2026-12-05T12:00:00Z",
  last_activity_at: "2026-12-06T12:00:00Z",
  profiles: { username: "ana", display_name: "Ana" },
  games: { slug: "elden-ring", title: "Elden Ring" },
  thread_replies: [{ count: 4 }],
  ...extra,
});

beforeEach(() => vi.clearAllMocks());

describe("listThreads", () => {
  it("devuelve los hilos con autor, juego y cantidad de respuestas", async () => {
    fakeSupabase({ threads: [row("t1")] });

    const { threads, hasMore } = await listThreads({ kind: "discusion" });
    expect(hasMore).toBe(false);
    expect(threads[0]).toMatchObject({
      id: "t1",
      title: "Guía de inicio",
      category: "guia",
      author: { username: "ana", display_name: "Ana" },
      game: { slug: "elden-ring", title: "Elden Ring" },
      reply_count: 4,
    });
  });

  it("filtra por tipo y ordena por la última actividad, la más reciente primero", async () => {
    const db = fakeSupabase({ threads: [] });

    await listThreads({ kind: "sugerencia" });
    expect(db.calls.threads.eqs).toEqual([["kind", "sugerencia"]]);
    expect(db.calls.threads.order).toEqual(["last_activity_at", { ascending: false }]);
  });

  it("suma los filtros de categoría y de estado cuando se piden", async () => {
    const db = fakeSupabase({ threads: [] });

    await listThreads({ kind: "discusion", category: "pregunta" });
    expect(db.calls.threads.eqs).toEqual([["kind", "discusion"], ["category", "pregunta"]]);

    await listThreads({ kind: "sugerencia", status: "hecha" });
    expect(db.calls.threads.eqs).toEqual([["kind", "sugerencia"], ["status", "hecha"]]);
  });

  it("filtra por juego uniendo con la tabla de juegos", async () => {
    const db = fakeSupabase({ threads: [] });

    await listThreads({ kind: "discusion", gameSlug: "elden-ring" });
    expect(db.calls.threads.select).toContain("games!inner");
    expect(db.calls.threads.eqs).toContainEqual(["games.slug", "elden-ring"]);

    await listThreads({ kind: "discusion" });
    expect(db.calls.threads.select).not.toContain("games!inner");
  });

  it("pagina de a 20 y avisa si hay más", async () => {
    const many = Array.from({ length: 21 }, (_, i) => row(`t${i}`));
    const db = fakeSupabase({ threads: many });

    const first = await listThreads({ kind: "discusion", page: 1 });
    expect(db.calls.threads.range).toEqual([0, 20]);
    expect(first.threads.length).toBe(20);
    expect(first.hasMore).toBe(true);

    await listThreads({ kind: "discusion", page: 3 });
    expect(db.calls.threads.range).toEqual([40, 60]);
  });

  it("una página inválida se toma como la primera", async () => {
    const db = fakeSupabase({ threads: [] });

    await listThreads({ kind: "discusion", page: 0 });
    expect(db.calls.threads.range).toEqual([0, 20]);
    await listThreads({ kind: "discusion", page: Number.NaN });
    expect(db.calls.threads.range).toEqual([0, 20]);
  });

  it("sin juego ni autor visibles los deja en null y sin respuestas cuenta cero", async () => {
    fakeSupabase({ threads: [row("t1", { profiles: null, games: null, thread_replies: [] })] });

    const { threads } = await listThreads({ kind: "discusion" });
    expect(threads[0].author).toBeNull();
    expect(threads[0].game).toBeNull();
    expect(threads[0].reply_count).toBe(0);
  });
});

describe("getThread", () => {
  it("un identificador inválido devuelve null sin consultar", async () => {
    const db = fakeSupabase({});

    expect(await getThread("xxx")).toBeNull();
    expect(db.from).not.toHaveBeenCalled();
  });

  it("devuelve el hilo con su texto y su autor", async () => {
    const db = fakeSupabase({ threads: [row(THREAD)] });

    const thread = await getThread(THREAD);
    expect(db.calls.threads.eqs).toEqual([["id", THREAD]]);
    expect(thread).toMatchObject({ id: THREAD, body: "Un texto de más de diez caracteres.", author_id: "u1" });
  });

  it("si no existe o no se ve devuelve null", async () => {
    fakeSupabase({ threads: [] });
    expect(await getThread(THREAD)).toBeNull();
  });
});

describe("listReplies", () => {
  it("devuelve las respuestas del hilo de la más antigua a la más nueva, hasta 100", async () => {
    const db = fakeSupabase({
      thread_replies: [{ id: "r1", thread_id: THREAD, author_id: "u2", body: "Hola", spoiler: false, hidden: false, created_at: "2026-12-06T13:00:00Z", profiles: { username: "beto" } }],
    });

    const replies = await listReplies(THREAD);
    expect(db.calls.thread_replies.eqs).toEqual([["thread_id", THREAD]]);
    expect(db.calls.thread_replies.order).toEqual(["created_at", { ascending: true }]);
    expect(db.calls.thread_replies.limit).toBe(100);
    expect(replies[0]).toMatchObject({ id: "r1", body: "Hola", author: { username: "beto" } });
  });

  it("un identificador inválido no consulta", async () => {
    const db = fakeSupabase({});

    expect(await listReplies("xxx")).toEqual([]);
    expect(db.from).not.toHaveBeenCalled();
  });
});

describe("listGameThreads", () => {
  it("devuelve las últimas discusiones de un juego", async () => {
    const db = fakeSupabase({ threads: [row("t1")] });

    const threads = await listGameThreads("c0000000-0000-0000-0000-000000000001", 3);
    expect(db.calls.threads.eqs).toEqual([["kind", "discusion"], ["game_id", "c0000000-0000-0000-0000-000000000001"]]);
    expect(db.calls.threads.order).toEqual(["last_activity_at", { ascending: false }]);
    expect(db.calls.threads.limit).toBe(3);
    expect(threads[0].id).toBe("t1");
  });
});
