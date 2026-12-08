import { beforeEach, describe, expect, it, vi } from "vitest";

const getCurrentUser = vi.fn();
const createClient = vi.fn();
const revalidatePath = vi.fn();

vi.mock("@/lib/auth/session", () => ({ getCurrentUser: () => getCurrentUser() }));
vi.mock("@/lib/supabase/server", () => ({ createClient: () => createClient() }));
vi.mock("next/cache", () => ({ revalidatePath: (p: string) => revalidatePath(p) }));

import { setSuggestionStatus } from "./actions";

const THREAD = "e0000000-0000-0000-0000-000000000001";

function fakeSupabase({ code, rows = [{ id: THREAD }] }: { code?: string; rows?: unknown[] } = {}) {
  const error = code ? { code, message: "boom" } : null;
  const select = vi.fn(async () => ({ data: error ? null : rows, error }));
  const eqKind = vi.fn(() => ({ select }));
  const eqId = vi.fn(() => ({ eq: eqKind }));
  const update = vi.fn(() => ({ eq: eqId }));
  const from = vi.fn(() => ({ update }));
  createClient.mockResolvedValue({ from });
  return { from, update, eqId, eqKind, select };
}

beforeEach(() => {
  vi.clearAllMocks();
  getCurrentUser.mockResolvedValue({ id: "a1", email: "a@b.c", role: "admin" });
});

describe("setSuggestionStatus", () => {
  it("sin sesión no toca la base", async () => {
    getCurrentUser.mockResolvedValue(null);
    const db = fakeSupabase();

    expect(await setSuggestionStatus(THREAD, "hecha")).toEqual({ ok: false, error: "Tenés que iniciar sesión para participar." });
    expect(db.update).not.toHaveBeenCalled();
  });

  it("una persona que no es administradora no toca la base", async () => {
    getCurrentUser.mockResolvedValue({ id: "u1", email: "a@b.c", role: "user" });
    const db = fakeSupabase();

    expect(await setSuggestionStatus(THREAD, "hecha")).toEqual({
      ok: false,
      error: "Solo la administración puede cambiar el estado.",
    });
    expect(db.update).not.toHaveBeenCalled();
  });

  it("un estado desconocido o un id mal formado no llegan a la base", async () => {
    const db = fakeSupabase();

    expect((await setSuggestionStatus(THREAD, "borrada" as never)).ok).toBe(false);
    expect((await setSuggestionStatus("no-es-un-id", "hecha")).ok).toBe(false);
    expect(db.update).not.toHaveBeenCalled();
  });

  it("el administrador cambia el estado, solo de sugerencias, y se actualizan las pantallas", async () => {
    const db = fakeSupabase();

    expect(await setSuggestionStatus(THREAD, "en_estudio")).toEqual({ ok: true });
    expect(db.from).toHaveBeenCalledWith("threads");
    expect(db.update).toHaveBeenCalledWith({ status: "en_estudio" });
    expect(db.eqId).toHaveBeenCalledWith("id", THREAD);
    expect(db.eqKind).toHaveBeenCalledWith("kind", "sugerencia");
    expect(revalidatePath).toHaveBeenCalledWith("/sugerencias");
    expect(revalidatePath).toHaveBeenCalledWith(`/discusiones/${THREAD}`);
  });

  it("si no se cambió ninguna fila (no existe o no es una sugerencia) avisa y no actualiza nada", async () => {
    fakeSupabase({ rows: [] });

    expect(await setSuggestionStatus(THREAD, "hecha")).toEqual({ ok: false, error: "No se pudo cambiar el estado." });
    expect(revalidatePath).not.toHaveBeenCalled();
  });

  it("si la base falla avisa con un mensaje claro", async () => {
    fakeSupabase({ code: "XX000" });

    expect(await setSuggestionStatus(THREAD, "hecha")).toEqual({ ok: false, error: "No se pudo cambiar el estado." });
  });
});
