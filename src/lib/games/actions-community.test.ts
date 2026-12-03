import { beforeEach, describe, expect, it, vi } from "vitest";

const requireAdmin = vi.fn();
const createClient = vi.fn();

vi.mock("@/lib/auth/session", () => ({ requireAdmin: () => requireAdmin() }));
vi.mock("@/lib/supabase/server", () => ({ createClient: () => createClient() }));
vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));

import { updateGame } from "./actions";

function fakeSupabase() {
  const update = vi.fn(() => ({ eq: async () => ({ error: null }) }));
  const client = {
    from: () => ({
      select: () => ({
        eq: () => ({ maybeSingle: async () => ({ data: { slug: "x", cover_path: null }, error: null }) }),
      }),
      update,
    }),
    storage: { from: () => ({ upload: vi.fn(), remove: vi.fn() }) },
  };
  createClient.mockResolvedValue(client);
  return { update };
}

function form(over: Record<string, string> = {}) {
  const data: Record<string, string> = {
    title: "Disco Elysium",
    studio: "ZA/UM",
    release_year: "2019",
    platforms: "PC",
    genres: "RPG",
    review_body: "",
    rating: "",
    ...over,
  };
  const fd = new FormData();
  for (const [k, v] of Object.entries(data)) fd.set(k, v);
  return fd;
}

beforeEach(() => {
  vi.clearAllMocks();
  requireAdmin.mockResolvedValue({ id: "admin-1", email: "a@a.com", role: "admin" });
});

describe("updateGame con juegos de la comunidad", () => {
  it("un juego del editor sigue exigiendo puntaje y reseña", async () => {
    const db = fakeSupabase();

    const r = await updateGame("g1", form());

    expect(r.ok).toBe(false);
    expect(db.update).not.toHaveBeenCalled();
  });

  it("un juego de la comunidad se puede guardar sin puntaje ni reseña", async () => {
    const db = fakeSupabase();

    const r = await updateGame("g1", form({ from_community: "1" }));

    expect(r.ok).toBe(true);
    expect(db.update).toHaveBeenCalledWith(expect.objectContaining({ rating: null, review_body: null }));
  });

  it("y se le puede cargar la reseña del editor", async () => {
    const db = fakeSupabase();

    await updateGame("g1", form({ from_community: "1", rating: "9", review_body: "Genial." }));

    expect(db.update).toHaveBeenCalledWith(expect.objectContaining({ rating: 9, review_body: "Genial." }));
  });

  it("el indicador no se guarda como columna", async () => {
    const db = fakeSupabase();

    await updateGame("g1", form({ from_community: "1" }));

    expect((db.update.mock.calls[0] as unknown[])[0]).not.toHaveProperty("from_community");
  });
});
