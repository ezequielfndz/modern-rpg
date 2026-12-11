import { beforeEach, describe, expect, it, vi } from "vitest";

const getCurrentUser = vi.fn();
const createClient = vi.fn();
const revalidatePath = vi.fn();

vi.mock("@/lib/auth/session", () => ({ getCurrentUser: () => getCurrentUser() }));
vi.mock("@/lib/supabase/server", () => ({ createClient: () => createClient() }));
vi.mock("next/cache", () => ({ revalidatePath: (p: string) => revalidatePath(p) }));

import { answerQuestion, startRun } from "./actions";

const RUN = "d0000000-0000-0000-0000-000000000001";
const GAME = "c0000000-0000-0000-0000-000000000001";

function fakeSupabase(result: { data?: unknown; error?: { code: string; message: string } | null }) {
  const rpc = vi.fn(async () => ({ data: result.data ?? null, error: result.error ?? null }));
  createClient.mockResolvedValue({ rpc });
  return { rpc };
}

const answerRow = (extra = {}) => ({
  correct: true,
  correct_option: 2,
  points: 9,
  bonus: 5,
  streak_bonus: 1,
  explanation: "Porque sí.",
  elapsed_ms: 800,
  timed_out: false,
  finished: false,
  score: 15,
  ...extra,
});

beforeEach(() => {
  vi.clearAllMocks();
  getCurrentUser.mockResolvedValue({ id: "u1", email: "a@b.c", role: "user" });
});

describe("startRun", () => {
  it("sin sesión no llama a la base", async () => {
    getCurrentUser.mockResolvedValue(null);
    const db = fakeSupabase({ data: RUN });

    expect(await startRun()).toEqual({ ok: false, error: "Tenés que iniciar sesión para jugar." });
    expect(db.rpc).not.toHaveBeenCalled();
  });

  it("un juego que no es un identificador no llega a la base", async () => {
    const db = fakeSupabase({ data: RUN });

    expect(await startRun("xxx")).toEqual({ ok: false, error: "Ese juego no existe." });
    expect(db.rpc).not.toHaveBeenCalled();
  });

  it("la mezcla manda p_game en null", async () => {
    const db = fakeSupabase({ data: RUN });

    expect(await startRun()).toEqual({ ok: true, runId: RUN });
    expect(db.rpc).toHaveBeenCalledWith("trivia_start", { p_game: null });
  });

  it("un juego manda su identificador", async () => {
    const db = fakeSupabase({ data: RUN });

    await startRun(GAME);

    expect(db.rpc).toHaveBeenCalledWith("trivia_start", { p_game: GAME });
  });

  it("traduce el límite diario y los demás errores", async () => {
    fakeSupabase({ error: { code: "TR002", message: "boom" } });
    expect(await startRun()).toEqual({ ok: false, error: "Ya jugaste las 3 partidas de hoy. Volvé mañana." });

    fakeSupabase({ error: { code: "TR003", message: "boom" } });
    expect(await startRun(GAME)).toEqual({ ok: false, error: "Todavía no hay suficientes preguntas para ese modo." });

    fakeSupabase({ error: { code: "XX000", message: "relation x does not exist" } });
    expect(await startRun()).toEqual({ ok: false, error: "No se pudo completar la acción. Intentá de nuevo." });
  });
});

describe("answerQuestion", () => {
  it("sin sesión no llama a la base", async () => {
    getCurrentUser.mockResolvedValue(null);
    const db = fakeSupabase({ data: [answerRow()] });

    expect(await answerQuestion(RUN, 1)).toEqual({ ok: false, error: "Tenés que iniciar sesión para jugar." });
    expect(db.rpc).not.toHaveBeenCalled();
  });

  it("una opción fuera de rango o una partida inválida no llegan a la base", async () => {
    const db = fakeSupabase({ data: [answerRow()] });

    expect((await answerQuestion(RUN, 4)).ok).toBe(false);
    expect((await answerQuestion("xxx", 1)).ok).toBe(false);
    expect(db.rpc).not.toHaveBeenCalled();
  });

  it("manda la partida y la opción, y devuelve el resultado con nombres de la app", async () => {
    const db = fakeSupabase({ data: [answerRow()] });

    expect(await answerQuestion(RUN, 1)).toEqual({
      ok: true,
      correct: true,
      correctOption: 2,
      points: 9,
      bonus: 5,
      streakBonus: 1,
      explanation: "Porque sí.",
      elapsedMs: 800,
      timedOut: false,
      finished: false,
      score: 15,
    });
    expect(db.rpc).toHaveBeenCalledWith("trivia_answer", { p_run: RUN, p_chosen: 1 });
  });

  it("al terminar la partida actualiza la portada de la trivia", async () => {
    fakeSupabase({ data: [answerRow({ finished: true })] });

    await answerQuestion(RUN, 1);

    expect(revalidatePath).toHaveBeenCalledWith("/trivia");
  });

  it("si la partida sigue, no actualiza nada", async () => {
    fakeSupabase({ data: [answerRow()] });

    await answerQuestion(RUN, 1);

    expect(revalidatePath).not.toHaveBeenCalled();
  });

  it("una partida ya terminada avisa que terminó", async () => {
    fakeSupabase({ error: { code: "TR005", message: "boom" } });

    expect(await answerQuestion(RUN, 1)).toEqual({ ok: false, error: "Esa partida ya terminó.", finished: true });
  });

  it("los demás errores se traducen y no marcan la partida como terminada", async () => {
    fakeSupabase({ error: { code: "TR006", message: "boom" } });

    expect(await answerQuestion(RUN, 1)).toEqual({ ok: false, error: "Esa pregunta todavía no salió o ya se respondió." });
  });

  it("una respuesta vacía de la base es un error genérico", async () => {
    fakeSupabase({ data: [] });

    expect(await answerQuestion(RUN, 1)).toEqual({ ok: false, error: "No se pudo completar la acción. Intentá de nuevo." });
  });
});
