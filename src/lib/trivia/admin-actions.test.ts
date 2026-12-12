import { beforeEach, describe, expect, it, vi } from "vitest";

const requireAdmin = vi.fn();
const createClient = vi.fn();
const revalidatePath = vi.fn();

vi.mock("@/lib/auth/session", () => ({ requireAdmin: () => requireAdmin() }));
vi.mock("@/lib/supabase/server", () => ({ createClient: () => createClient() }));
vi.mock("next/cache", () => ({ revalidatePath: (p: string) => revalidatePath(p) }));

import { createQuestion, deleteQuestion, updateQuestion } from "./admin-actions";

const ID = "d0000000-0000-0000-0000-000000000001";

function form(overrides: Record<string, string> = {}) {
  const data = new FormData();
  const base: Record<string, string> = {
    body: "¿Qué estudio desarrolló Baldur's Gate 3?",
    option_0: "Larian Studios",
    option_1: "BioWare",
    option_2: "Obsidian",
    option_3: "Bethesda",
    correct_index: "0",
    explanation: "",
    game_id: "",
    published: "on",
    ...overrides,
  };
  for (const [key, value] of Object.entries(base)) data.set(key, value);
  return data;
}

const ROW = {
  body: "¿Qué estudio desarrolló Baldur's Gate 3?",
  options: ["Larian Studios", "BioWare", "Obsidian", "Bethesda"],
  correct_index: 0,
  explanation: null,
  game_id: null,
  published: true,
};

function fakeDb(result: { data?: unknown; error?: unknown } = {}) {
  const insert = vi.fn(async () => ({ error: result.error ?? null }));
  const select = vi.fn(async () => ({ data: result.data ?? [{ id: ID }], error: result.error ?? null }));
  const updateEq = vi.fn(() => ({ select }));
  const update = vi.fn(() => ({ eq: updateEq }));
  const deleteEq = vi.fn(async () => ({ error: result.error ?? null }));
  const del = vi.fn(() => ({ eq: deleteEq }));
  const from = vi.fn(() => ({ insert, update, delete: del }));
  createClient.mockResolvedValue({ from });
  return { from, insert, update, updateEq, del, deleteEq };
}

beforeEach(() => {
  vi.clearAllMocks();
  requireAdmin.mockResolvedValue({ id: "a1", role: "admin" });
});

describe("createQuestion", () => {
  it("exige ser administrador antes de hacer nada", async () => {
    requireAdmin.mockRejectedValue(new Error("NEXT_NOT_FOUND"));
    const db = fakeDb();

    await expect(createQuestion(form())).rejects.toThrow("NEXT_NOT_FOUND");
    expect(db.from).not.toHaveBeenCalled();
  });

  it("guarda la pregunta en trivia_questions y actualiza la lista", async () => {
    const db = fakeDb();

    expect(await createQuestion(form())).toEqual({ ok: true });
    expect(db.from).toHaveBeenCalledWith("trivia_questions");
    expect(db.insert).toHaveBeenCalledWith(ROW);
    expect(revalidatePath).toHaveBeenCalledWith("/admin/trivia");
    expect(revalidatePath).toHaveBeenCalledWith("/trivia");
  });

  it("con datos inválidos devuelve los errores por campo y no toca la base", async () => {
    const db = fakeDb();

    const result = await createQuestion(form({ body: "" }));

    expect(result.ok).toBe(false);
    if (result.ok) return;
    expect(Object.keys(result.errors).sort()).toEqual(["body"]);
    expect(db.insert).not.toHaveBeenCalled();
  });

  it("opciones repetidas se informan en «options»", async () => {
    fakeDb();

    const result = await createQuestion(form({ option_1: "Larian Studios" }));

    expect(result).toEqual({ ok: false, errors: { options: ["Las cuatro opciones tienen que ser distintas."] } });
  });

  it("si la base falla devuelve un error general sin mostrar su texto", async () => {
    fakeDb({ error: { message: "violates check constraint secreto" } });

    const result = await createQuestion(form());

    expect(result).toEqual({ ok: false, errors: { form: ["No se pudo guardar la pregunta. Intentá de nuevo."] } });
    expect(revalidatePath).not.toHaveBeenCalled();
  });
});

describe("updateQuestion", () => {
  it("exige ser administrador", async () => {
    requireAdmin.mockRejectedValue(new Error("NEXT_NOT_FOUND"));
    const db = fakeDb();

    await expect(updateQuestion(ID, form())).rejects.toThrow("NEXT_NOT_FOUND");
    expect(db.from).not.toHaveBeenCalled();
  });

  it("actualiza solo la pregunta indicada", async () => {
    const db = fakeDb();

    expect(await updateQuestion(ID, form({ correct_index: "2", published: "" }))).toEqual({ ok: true });
    expect(db.update).toHaveBeenCalledWith({ ...ROW, correct_index: 2, published: false });
    expect(db.updateEq).toHaveBeenCalledWith("id", ID);
  });

  it("un identificador inválido no llega a la base", async () => {
    const db = fakeDb();

    expect(await updateQuestion("xxx", form())).toEqual({ ok: false, errors: { form: ["La pregunta no existe."] } });
    expect(db.from).not.toHaveBeenCalled();
  });

  it("si no existe ninguna pregunta con ese identificador lo avisa", async () => {
    fakeDb({ data: [] });

    expect(await updateQuestion(ID, form())).toEqual({ ok: false, errors: { form: ["La pregunta no existe."] } });
    expect(revalidatePath).not.toHaveBeenCalled();
  });

  it("con datos inválidos no toca la base", async () => {
    const db = fakeDb();

    const result = await updateQuestion(ID, form({ correct_index: "" }));

    expect(result.ok).toBe(false);
    expect(db.update).not.toHaveBeenCalled();
  });
});

describe("deleteQuestion", () => {
  it("exige ser administrador", async () => {
    requireAdmin.mockRejectedValue(new Error("NEXT_NOT_FOUND"));
    const db = fakeDb();

    await expect(deleteQuestion(ID)).rejects.toThrow("NEXT_NOT_FOUND");
    expect(db.from).not.toHaveBeenCalled();
  });

  it("borra la pregunta y actualiza la lista", async () => {
    const db = fakeDb();

    expect(await deleteQuestion(ID)).toEqual({ ok: true });
    expect(db.deleteEq).toHaveBeenCalledWith("id", ID);
    expect(revalidatePath).toHaveBeenCalledWith("/admin/trivia");
  });

  it("un identificador inválido no llega a la base", async () => {
    const db = fakeDb();

    expect(await deleteQuestion("xxx")).toEqual({ ok: false, error: "La pregunta no existe." });
    expect(db.from).not.toHaveBeenCalled();
  });

  it("si la base falla devuelve un mensaje en castellano", async () => {
    fakeDb({ error: { message: "boom" } });

    expect(await deleteQuestion(ID)).toEqual({ ok: false, error: "No se pudo borrar la pregunta." });
  });
});
