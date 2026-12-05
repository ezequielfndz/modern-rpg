import { beforeEach, describe, expect, it, vi } from "vitest";

const getCurrentUser = vi.fn();
const createClient = vi.fn();
const revalidatePath = vi.fn();

vi.mock("@/lib/auth/session", () => ({ getCurrentUser: () => getCurrentUser() }));
vi.mock("@/lib/supabase/server", () => ({ createClient: () => createClient() }));
vi.mock("next/cache", () => ({ revalidatePath: (p: string) => revalidatePath(p) }));

import { castVote } from "./actions";

const REVIEW = "d0000000-0000-0000-0000-000000000001";

function fakeSupabase(code?: string) {
  const insert = vi.fn(async () => ({ error: code ? { code, message: "boom" } : null }));
  const from = vi.fn(() => ({ insert }));
  createClient.mockResolvedValue({ from });
  return { insert, from };
}

beforeEach(() => {
  vi.clearAllMocks();
  getCurrentUser.mockResolvedValue({ id: "u1", email: "a@b.c", role: "user" });
});

describe("castVote", () => {
  it("sin sesión no escribe nada", async () => {
    getCurrentUser.mockResolvedValue(null);
    const db = fakeSupabase();

    expect(await castVote(REVIEW)).toEqual({ ok: false, error: "Tenés que iniciar sesión para votar." });
    expect(db.insert).not.toHaveBeenCalled();
  });

  it("un identificador que no es válido no llega a la base", async () => {
    const db = fakeSupabase();

    expect(await castVote("xxx")).toEqual({ ok: false, error: "Esa reseña no existe." });
    expect(db.insert).not.toHaveBeenCalled();
  });

  it("guarda el voto en review_votes mandando solo la reseña", async () => {
    const db = fakeSupabase();

    expect(await castVote(REVIEW)).toEqual({ ok: true });
    expect(db.from).toHaveBeenCalledWith("review_votes");
    expect(db.insert).toHaveBeenCalledWith({ review_id: REVIEW });
  });

  it("actualiza la portada y la página de la semana", async () => {
    fakeSupabase();

    await castVote(REVIEW);

    expect(revalidatePath).toHaveBeenCalledWith("/semana");
    expect(revalidatePath).toHaveBeenCalledWith("/");
  });

  const errores: Array<[string, string]> = [
    ["23505", "Ya votaste esta semana."],
    ["RV001", "No podés votar tu propia reseña."],
    ["RV002", "Esa reseña ya no compite: solo se votan las de esta semana."],
    ["RV003", "Esa reseña no compite."],
    ["XX000", "No se pudo registrar el voto. Intentá de nuevo."],
  ];
  for (const [code, message] of errores) {
    it(`traduce el error ${code}`, async () => {
      fakeSupabase(code);

      expect(await castVote(REVIEW)).toEqual({ ok: false, error: message });
      expect(revalidatePath).not.toHaveBeenCalled();
    });
  }
});
