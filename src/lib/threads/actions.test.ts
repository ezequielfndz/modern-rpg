import { beforeEach, describe, expect, it, vi } from "vitest";

const getCurrentUser = vi.fn();
const createClient = vi.fn();
const revalidatePath = vi.fn();

vi.mock("@/lib/auth/session", () => ({ getCurrentUser: () => getCurrentUser() }));
vi.mock("@/lib/supabase/server", () => ({ createClient: () => createClient() }));
vi.mock("next/cache", () => ({ revalidatePath: (p: string) => revalidatePath(p) }));

import { createReply, createThread, deleteReply, deleteThread } from "./actions";

const GAME = "c0000000-0000-0000-0000-000000000001";
const THREAD = "e0000000-0000-0000-0000-000000000001";
const REPLY = "f0000000-0000-0000-0000-000000000001";

type Fake = { code?: string; rows?: unknown[] };

function fakeSupabase({ code, rows = [{ id: "x" }] }: Fake = {}) {
  const error = code ? { code, message: "boom" } : null;
  const insert = vi.fn(() => ({
    select: () => ({ single: async () => ({ data: error ? null : { id: THREAD }, error }) }),
    then: (resolve: (v: { error: unknown }) => unknown) => resolve({ error }),
  }));
  const eq = vi.fn(() => ({ select: async () => ({ data: error ? null : rows, error }) }));
  const del = vi.fn(() => ({ eq }));
  const from = vi.fn(() => ({ insert, delete: del }));
  createClient.mockResolvedValue({ from });
  return { insert, eq, del, from };
}

const discussion = { kind: "discusion", category: "guia", title: "Guía de inicio", body: "Un texto de más de diez caracteres.", game_id: GAME, spoiler: true } as const;

beforeEach(() => {
  vi.clearAllMocks();
  getCurrentUser.mockResolvedValue({ id: "u1", email: "a@b.c", role: "user" });
});

describe("createThread", () => {
  it("sin sesión no escribe nada", async () => {
    getCurrentUser.mockResolvedValue(null);
    const db = fakeSupabase();

    expect(await createThread(discussion)).toEqual({ ok: false, error: "Tenés que iniciar sesión para participar." });
    expect(db.insert).not.toHaveBeenCalled();
  });

  it("un texto inválido no llega a la base", async () => {
    const db = fakeSupabase();

    const result = await createThread({ ...discussion, title: "ab" });
    expect(result.ok).toBe(false);
    expect(db.insert).not.toHaveBeenCalled();
  });

  it("guarda la discusión mandando solo los campos permitidos y devuelve el id", async () => {
    const db = fakeSupabase();

    expect(await createThread(discussion)).toEqual({ ok: true, id: THREAD });
    expect(db.from).toHaveBeenCalledWith("threads");
    expect(db.insert).toHaveBeenCalledWith({
      kind: "discusion",
      category: "guia",
      game_id: GAME,
      title: "Guía de inicio",
      body: "Un texto de más de diez caracteres.",
      spoiler: true,
    });
  });

  it("una sugerencia se guarda sin categoría ni juego", async () => {
    const db = fakeSupabase();

    await createThread({ kind: "sugerencia", title: "Una idea", body: "Un texto de más de diez caracteres." });
    expect(db.insert).toHaveBeenCalledWith({
      kind: "sugerencia",
      category: null,
      game_id: null,
      title: "Una idea",
      body: "Un texto de más de diez caracteres.",
      spoiler: false,
    });
  });

  it("traduce los errores de la base", async () => {
    fakeSupabase({ code: "TH001" });
    expect(await createThread(discussion)).toEqual({ ok: false, error: "Llegaste al límite de 3 hilos por día. Probá de nuevo mañana." });

    fakeSupabase({ code: "TH004" });
    expect(await createThread(discussion)).toEqual({ ok: false, error: "Ese juego no está disponible." });

    fakeSupabase({ code: "XX000" });
    expect(await createThread(discussion)).toEqual({ ok: false, error: "No se pudo publicar. Intentá de nuevo." });
  });

  it("al publicar refresca la lista que corresponde y la ficha del juego", async () => {
    fakeSupabase();
    await createThread(discussion);
    expect(revalidatePath).toHaveBeenCalledWith("/discusiones");
    expect(revalidatePath).toHaveBeenCalledWith("/juegos/[slug]");

    revalidatePath.mockClear();
    fakeSupabase();
    await createThread({ kind: "sugerencia", title: "Una idea", body: "Un texto de más de diez caracteres." });
    expect(revalidatePath).toHaveBeenCalledWith("/sugerencias");
  });

  it("si falla no refresca nada", async () => {
    fakeSupabase({ code: "TH001" });
    await createThread(discussion);
    expect(revalidatePath).not.toHaveBeenCalled();
  });
});

describe("createReply", () => {
  it("sin sesión no escribe nada", async () => {
    getCurrentUser.mockResolvedValue(null);
    const db = fakeSupabase();

    expect(await createReply({ thread_id: THREAD, body: "Hola" })).toEqual({ ok: false, error: "Tenés que iniciar sesión para participar." });
    expect(db.insert).not.toHaveBeenCalled();
  });

  it("una respuesta vacía no llega a la base", async () => {
    const db = fakeSupabase();

    expect((await createReply({ thread_id: THREAD, body: "   " })).ok).toBe(false);
    expect(db.insert).not.toHaveBeenCalled();
  });

  it("guarda la respuesta mandando solo los campos permitidos", async () => {
    const db = fakeSupabase();

    expect(await createReply({ thread_id: THREAD, body: " Hola ", spoiler: true })).toEqual({ ok: true });
    expect(db.from).toHaveBeenCalledWith("thread_replies");
    expect(db.insert).toHaveBeenCalledWith({ thread_id: THREAD, body: "Hola", spoiler: true });
  });

  it("traduce los errores de la base", async () => {
    fakeSupabase({ code: "TH002" });
    expect(await createReply({ thread_id: THREAD, body: "Hola" })).toEqual({ ok: false, error: "Llegaste al límite de 20 respuestas por día. Probá de nuevo mañana." });

    fakeSupabase({ code: "TH003" });
    expect(await createReply({ thread_id: THREAD, body: "Hola" })).toEqual({ ok: false, error: "Este hilo ya no admite respuestas." });

    fakeSupabase({ code: "XX000" });
    expect(await createReply({ thread_id: THREAD, body: "Hola" })).toEqual({ ok: false, error: "No se pudo publicar. Intentá de nuevo." });
  });

  it("al responder refresca el hilo y las listas", async () => {
    fakeSupabase();
    await createReply({ thread_id: THREAD, body: "Hola" });

    expect(revalidatePath).toHaveBeenCalledWith(`/discusiones/${THREAD}`);
    expect(revalidatePath).toHaveBeenCalledWith("/discusiones");
    expect(revalidatePath).toHaveBeenCalledWith("/sugerencias");
  });
});

describe("deleteThread", () => {
  it("sin sesión no borra nada", async () => {
    getCurrentUser.mockResolvedValue(null);
    const db = fakeSupabase();

    expect((await deleteThread(THREAD)).ok).toBe(false);
    expect(db.del).not.toHaveBeenCalled();
  });

  it("un identificador inválido no llega a la base", async () => {
    const db = fakeSupabase();

    expect((await deleteThread("xxx")).ok).toBe(false);
    expect(db.del).not.toHaveBeenCalled();
  });

  it("borra el hilo por id y refresca las listas", async () => {
    const db = fakeSupabase();

    expect(await deleteThread(THREAD)).toEqual({ ok: true });
    expect(db.from).toHaveBeenCalledWith("threads");
    expect(db.eq).toHaveBeenCalledWith("id", THREAD);
    expect(revalidatePath).toHaveBeenCalledWith("/discusiones");
    expect(revalidatePath).toHaveBeenCalledWith("/sugerencias");
  });

  it("si no se borró nada (no era suyo) lo dice", async () => {
    fakeSupabase({ rows: [] });
    expect(await deleteThread(THREAD)).toEqual({ ok: false, error: "No se pudo borrar. Puede que ya no exista." });
    expect(revalidatePath).not.toHaveBeenCalled();
  });

  it("si la base falla da un mensaje genérico", async () => {
    fakeSupabase({ code: "XX000" });
    expect(await deleteThread(THREAD)).toEqual({ ok: false, error: "No se pudo borrar. Puede que ya no exista." });
  });
});

describe("deleteReply", () => {
  it("borra la respuesta por id y refresca los hilos", async () => {
    const db = fakeSupabase();

    expect(await deleteReply(REPLY)).toEqual({ ok: true });
    expect(db.from).toHaveBeenCalledWith("thread_replies");
    expect(db.eq).toHaveBeenCalledWith("id", REPLY);
    expect(revalidatePath).toHaveBeenCalledWith("/discusiones/[id]");
  });

  it("sin sesión, con id inválido o sin filas borradas devuelve error", async () => {
    getCurrentUser.mockResolvedValue(null);
    fakeSupabase();
    expect((await deleteReply(REPLY)).ok).toBe(false);

    getCurrentUser.mockResolvedValue({ id: "u1", email: "a@b.c", role: "user" });
    expect((await deleteReply("xxx")).ok).toBe(false);

    fakeSupabase({ rows: [] });
    expect((await deleteReply(REPLY)).ok).toBe(false);
  });
});
