import { beforeEach, describe, expect, it, vi } from "vitest";

const getCurrentUser = vi.fn();
const createClient = vi.fn();

vi.mock("@/lib/auth/session", () => ({ getCurrentUser: () => getCurrentUser() }));
vi.mock("@/lib/supabase/server", () => ({ createClient: () => createClient() }));

import { deleteReview, saveReview } from "./actions";

// Supabase falso: solo las llamadas que usan las acciones.
function fakeSupabase(opts: {
  existingReviewId?: string;
  reviewAuthorId?: string;
  insertError?: { message: string; code?: string };
} = {}) {
  const insert = vi.fn(async () => ({ error: opts.insertError ?? null }));
  const update = vi.fn(() => ({ eq: async () => ({ error: null }) }));
  const del = vi.fn(() => ({ eq: async () => ({ error: null }) }));
  const client = {
    from: () => ({
      select: () => ({
        // saveReview: .eq("game_id").eq("user_id").maybeSingle()
        eq: () => ({
          eq: () => ({
            maybeSingle: async () => ({
              data: opts.existingReviewId ? { id: opts.existingReviewId } : null,
              error: null,
            }),
          }),
          // deleteReview: .eq("id").maybeSingle()
          maybeSingle: async () => ({
            data: opts.reviewAuthorId ? { user_id: opts.reviewAuthorId } : null,
            error: null,
          }),
        }),
      }),
      insert,
      update,
      delete: del,
    }),
  };
  return { client, insert, update, del };
}

function reviewForm(over: Record<string, string> = {}) {
  const data = { rating: "8", body: "Una reseña con suficiente texto.", ...over };
  const fd = new FormData();
  for (const [k, v] of Object.entries(data)) fd.set(k, v);
  return fd;
}

const user = { id: "u1", email: "u@u.com", role: "user" as const };
const admin = { id: "a1", email: "a@a.com", role: "admin" as const };

beforeEach(() => {
  vi.clearAllMocks();
  getCurrentUser.mockResolvedValue(user);
});

describe("saveReview", () => {
  it("rechaza si no hay sesión", async () => {
    const db = fakeSupabase();
    createClient.mockResolvedValue(db.client);
    getCurrentUser.mockResolvedValue(null);

    const result = await saveReview("g1", reviewForm());

    expect(result.ok).toBe(false);
    expect(db.insert).not.toHaveBeenCalled();
    expect(db.update).not.toHaveBeenCalled();
  });

  it("devuelve errores por campo con un texto demasiado corto", async () => {
    const db = fakeSupabase();
    createClient.mockResolvedValue(db.client);

    const result = await saveReview("g1", reviewForm({ body: "corto" }));

    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.errors.body).toBeDefined();
    expect(db.insert).not.toHaveBeenCalled();
  });

  it("crea la reseña a nombre de quien tiene la sesión", async () => {
    const db = fakeSupabase();
    createClient.mockResolvedValue(db.client);

    const result = await saveReview("g1", reviewForm());

    expect(result).toEqual({ ok: true });
    expect(db.insert).toHaveBeenCalledWith(
      expect.objectContaining({ game_id: "g1", user_id: "u1", rating: 8 }),
    );
  });

  it("edita la reseña existente en vez de duplicar", async () => {
    const db = fakeSupabase({ existingReviewId: "r1" });
    createClient.mockResolvedValue(db.client);

    const result = await saveReview("g1", reviewForm({ rating: "9" }));

    expect(result).toEqual({ ok: true });
    expect(db.update).toHaveBeenCalledWith(expect.objectContaining({ rating: 9 }));
    expect(db.insert).not.toHaveBeenCalled();
  });

  it("guarda la puntuación vacía como null", async () => {
    const db = fakeSupabase();
    createClient.mockResolvedValue(db.client);

    await saveReview("g1", reviewForm({ rating: "" }));

    expect(db.insert).toHaveBeenCalledWith(expect.objectContaining({ rating: null }));
  });

  it("avisa si otra reseña del mismo juego se guardó al mismo tiempo", async () => {
    const db = fakeSupabase({ insertError: { message: "duplicate", code: "23505" } });
    createClient.mockResolvedValue(db.client);

    const result = await saveReview("g1", reviewForm());

    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.errors.form).toBeDefined();
  });
});

describe("deleteReview", () => {
  it("rechaza si no hay sesión", async () => {
    const db = fakeSupabase({ reviewAuthorId: "u1" });
    createClient.mockResolvedValue(db.client);
    getCurrentUser.mockResolvedValue(null);

    expect((await deleteReview("r1")).ok).toBe(false);
    expect(db.del).not.toHaveBeenCalled();
  });

  it("rechaza al que no es autor ni admin", async () => {
    const db = fakeSupabase({ reviewAuthorId: "otro-usuario" });
    createClient.mockResolvedValue(db.client);

    expect((await deleteReview("r1")).ok).toBe(false);
    expect(db.del).not.toHaveBeenCalled();
  });

  it("deja borrar al autor", async () => {
    const db = fakeSupabase({ reviewAuthorId: "u1" });
    createClient.mockResolvedValue(db.client);

    expect(await deleteReview("r1")).toEqual({ ok: true });
    expect(db.del).toHaveBeenCalledTimes(1);
  });

  it("deja borrar al admin una reseña ajena", async () => {
    const db = fakeSupabase({ reviewAuthorId: "otro-usuario" });
    createClient.mockResolvedValue(db.client);
    getCurrentUser.mockResolvedValue(admin);

    expect(await deleteReview("r1")).toEqual({ ok: true });
    expect(db.del).toHaveBeenCalledTimes(1);
  });

  it("avisa si la reseña no existe", async () => {
    const db = fakeSupabase();
    createClient.mockResolvedValue(db.client);

    expect((await deleteReview("r1")).ok).toBe(false);
    expect(db.del).not.toHaveBeenCalled();
  });
});
