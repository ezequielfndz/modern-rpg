import { beforeEach, describe, expect, it, vi } from "vitest";

const getCurrentUser = vi.fn();
const createClient = vi.fn();
const createPublicClient = vi.fn();

vi.mock("@/lib/auth/session", () => ({ getCurrentUser: () => getCurrentUser() }));
vi.mock("@/lib/supabase/server", () => ({ createClient: () => createClient() }));
vi.mock("@/lib/supabase/public", () => ({ createPublicClient: () => createPublicClient() }));

import {
  getActiveRun,
  getAvailability,
  getQuestion,
  getRunSummary,
  getRunsToday,
  listTotalRanking,
  listWeeklyRanking,
} from "./queries";

const RUN = "d0000000-0000-0000-0000-000000000001";

type Result = { data?: unknown; count?: number | null; error?: { code: string } | null };

// Cada tabla devuelve su resultado; la cadena de filtros se limita a encadenar.
function fakeTables(tables: Record<string, Result>) {
  const calls: Record<string, { selected?: string; gtes: Array<[string, unknown]>; eqs: Array<[string, unknown]> }> = {};
  const from = vi.fn((table: string) => {
    const c = (calls[table] = { gtes: [], eqs: [] } as (typeof calls)[string]);
    const result = tables[table] ?? { data: [] };
    const chain: Record<string, unknown> = {
      eq: (col: string, v: unknown) => (c.eqs.push([col, v]), chain),
      is: () => chain,
      gte: (col: string, v: unknown) => (c.gtes.push([col, v]), chain),
      order: () => chain,
      limit: () => chain,
      maybeSingle: async () => ({ data: Array.isArray(result.data) ? (result.data[0] ?? null) : (result.data ?? null), error: null }),
      then: (resolve: (v: Result) => unknown) => resolve({ data: result.data ?? null, count: result.count ?? null, error: null }),
    };
    return {
      select: (columns: string) => {
        c.selected = columns;
        return chain;
      },
    };
  });
  createClient.mockResolvedValue({ from });
  return { from, calls };
}

function fakeRpc(client: typeof createClient, result: Result) {
  const rpc = vi.fn(async () => ({ data: result.data ?? null, error: result.error ?? null }));
  client.mockReturnValue({ rpc });
  if (client === createClient) createClient.mockResolvedValue({ rpc });
  return rpc;
}

beforeEach(() => {
  vi.clearAllMocks();
  getCurrentUser.mockResolvedValue({ id: "u1", email: "a@b.c", role: "user" });
});

describe("getQuestion", () => {
  it("devuelve la pregunta con nombres de la app", async () => {
    const rpc = fakeRpc(createClient, {
      data: [{ pos: 3, total: 10, body: "¿Quién?", options: ["a", "b", "c", "d"], seconds_left: "7.25" }],
    });

    expect(await getQuestion(RUN)).toEqual({
      status: "question",
      question: { pos: 3, total: 10, body: "¿Quién?", options: ["a", "b", "c", "d"], secondsLeft: 7.25 },
    });
    expect(rpc).toHaveBeenCalledWith("trivia_question", { p_run: RUN });
  });

  it("sin filas la partida terminó", async () => {
    fakeRpc(createClient, { data: [] });

    expect(await getQuestion(RUN)).toEqual({ status: "finished" });
  });

  it("una partida que no existe o no es tuya figura como inexistente", async () => {
    fakeRpc(createClient, { error: { code: "TR004" } });

    expect(await getQuestion(RUN)).toEqual({ status: "missing" });
  });

  it("un identificador inválido no llega a la base", async () => {
    const rpc = fakeRpc(createClient, { data: [] });

    expect(await getQuestion("xxx")).toEqual({ status: "missing" });
    expect(rpc).not.toHaveBeenCalled();
  });
});

describe("getRunSummary", () => {
  const run = (extra = {}) => ({
    id: RUN,
    score: 34,
    correct_count: 6,
    started_at: "2026-12-10T20:00:00Z",
    finished_at: "2026-12-10T20:03:00Z",
    ...extra,
  });

  it("devuelve null si la partida no existe o no es tuya", async () => {
    fakeTables({ trivia_runs: { data: [] } });

    expect(await getRunSummary(RUN)).toBeNull();
  });

  it("una partida en curso no trae respuestas ni las pide", async () => {
    const db = fakeTables({ trivia_runs: { data: [run({ finished_at: null })] } });

    const summary = await getRunSummary(RUN);

    expect(summary?.answers).toEqual([]);
    expect(summary?.finishedAt).toBeNull();
    expect(db.from).not.toHaveBeenCalledWith("trivia_run_questions");
  });

  it("una partida terminada trae sus respuestas", async () => {
    fakeTables({
      trivia_runs: { data: [run()] },
      trivia_run_questions: {
        data: [
          {
            pos: 1,
            body: "¿Quién?",
            options: ["a", "b", "c", "d"],
            correct_pos: 2,
            chosen: 2,
            correct: true,
            points: 6,
            bonus: 3,
            streak_bonus: 0,
            elapsed_ms: 2500,
            explanation: "Porque sí.",
          },
          {
            pos: 2,
            body: "¿Dónde?",
            options: ["a", "b", "c", "d"],
            correct_pos: 0,
            chosen: null,
            correct: null,
            points: null,
            bonus: null,
            streak_bonus: null,
            elapsed_ms: null,
            explanation: null,
          },
        ],
      },
    });

    const summary = await getRunSummary(RUN);

    expect(summary).toMatchObject({ id: RUN, score: 34, correctCount: 6 });
    expect(summary?.answers[0]).toEqual({
      pos: 1,
      body: "¿Quién?",
      options: ["a", "b", "c", "d"],
      correctPos: 2,
      chosen: 2,
      correct: true,
      points: 6,
      bonus: 3,
      streakBonus: 0,
      elapsedMs: 2500,
      explanation: "Porque sí.",
    });
    expect(summary?.answers[1]).toMatchObject({ chosen: null, correct: false, points: 0, elapsedMs: 0 });
  });

  it("un identificador inválido no llega a la base", async () => {
    const db = fakeTables({});

    expect(await getRunSummary("xxx")).toBeNull();
    expect(db.from).not.toHaveBeenCalled();
  });
});

describe("getActiveRun", () => {
  it("sin sesión es null", async () => {
    getCurrentUser.mockResolvedValue(null);
    fakeTables({});

    expect(await getActiveRun()).toBeNull();
  });

  it("devuelve la partida en curso", async () => {
    fakeTables({ trivia_runs: { data: [{ id: RUN, pos: 4 }] } });

    expect(await getActiveRun()).toEqual({ id: RUN, pos: 4 });
  });

  it("sin partida en curso es null", async () => {
    fakeTables({ trivia_runs: { data: [] } });

    expect(await getActiveRun()).toBeNull();
  });
});

describe("getRunsToday", () => {
  it("sin sesión es null", async () => {
    getCurrentUser.mockResolvedValue(null);
    fakeTables({});

    expect(await getRunsToday()).toBeNull();
  });

  it("cuenta las partidas de hoy y las que quedan", async () => {
    const db = fakeTables({ trivia_runs: { count: 2 } });

    expect(await getRunsToday()).toEqual({ used: 2, left: 1 });
    expect(db.calls.trivia_runs.gtes[0][0]).toBe("started_at");
  });

  it("nunca devuelve menos de cero", async () => {
    fakeTables({ trivia_runs: { count: 5 } });

    expect(await getRunsToday()).toEqual({ used: 5, left: 0 });
  });

  it("sin partidas quedan las tres", async () => {
    fakeTables({ trivia_runs: { count: 0 } });

    expect(await getRunsToday()).toEqual({ used: 0, left: 3 });
  });
});

describe("getAvailability", () => {
  it("separa la mezcla de los juegos", async () => {
    const rpc = fakeRpc(createPublicClient, {
      data: [
        { game_id: null, slug: null, title: null, questions: 35 },
        { game_id: "c1", slug: "juego-1", title: "Uno", questions: 10 },
      ],
    });

    expect(await getAvailability()).toEqual({
      mix: true,
      mixQuestions: 35,
      games: [{ id: "c1", slug: "juego-1", title: "Uno", questions: 10 }],
    });
    expect(rpc).toHaveBeenCalledWith("trivia_available");
  });

  it("sin preguntas suficientes no hay nada", async () => {
    fakeRpc(createPublicClient, { data: [] });

    expect(await getAvailability()).toEqual({ mix: false, mixQuestions: 0, games: [] });
  });
});

describe("rankings", () => {
  const person = { place: "1", user_id: "u2", username: "ana", display_name: "Ana", avatar_url: null, score: 89 };

  it("el semanal usa la semana actual por defecto", async () => {
    const rpc = fakeRpc(createPublicClient, { data: [{ ...person, correct_count: 10 }] });

    expect(await listWeeklyRanking()).toEqual([
      { place: 1, userId: "u2", username: "ana", displayName: "Ana", avatarUrl: null, score: 89, correctCount: 10 },
    ]);
    expect(rpc).toHaveBeenCalledWith("trivia_ranking_weekly", {});
  });

  it("el semanal acepta otra semana", async () => {
    const rpc = fakeRpc(createPublicClient, { data: [] });

    await listWeeklyRanking("2026-12-07");

    expect(rpc).toHaveBeenCalledWith("trivia_ranking_weekly", { p_week: "2026-12-07" });
  });

  it("el histórico trae el total de partidas", async () => {
    const rpc = fakeRpc(createPublicClient, { data: [{ ...person, score: 120, games: 4 }] });

    expect(await listTotalRanking()).toEqual([
      { place: 1, userId: "u2", username: "ana", displayName: "Ana", avatarUrl: null, score: 120, games: 4 },
    ]);
    expect(rpc).toHaveBeenCalledWith("trivia_ranking_total");
  });

  it("sin datos devuelve listas vacías", async () => {
    fakeRpc(createPublicClient, { data: null });

    expect(await listWeeklyRanking()).toEqual([]);
    expect(await listTotalRanking()).toEqual([]);
  });
});
