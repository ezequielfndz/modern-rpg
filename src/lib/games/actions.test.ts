import { beforeEach, describe, expect, it, vi } from "vitest";

const requireAdmin = vi.fn();
const createClient = vi.fn();

vi.mock("@/lib/auth/session", () => ({ requireAdmin: () => requireAdmin() }));
vi.mock("@/lib/supabase/server", () => ({ createClient: () => createClient() }));
vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));

import { createGame, deleteGame, updateGame } from "./actions";

// Supabase falso: solo las llamadas que usan las acciones.
function fakeSupabase(opts: { taken?: string[]; insertError?: string } = {}) {
  const insert = vi.fn(async () => ({
    error: opts.insertError ? { message: opts.insertError } : null,
  }));
  const update = vi.fn(() => ({ eq: async () => ({ error: null }) }));
  const del = vi.fn(() => ({ eq: async () => ({ error: null }) }));
  const upload = vi.fn(async () => ({ error: null }));
  const remove = vi.fn(async () => ({ error: null }));
  const client = {
    from: () => ({
      select: () => ({
        like: async () => ({
          data: (opts.taken ?? []).map((slug) => ({ slug })),
          error: null,
        }),
        eq: () => ({
          maybeSingle: async () => ({ data: { cover_path: null }, error: null }),
        }),
      }),
      insert,
      update,
      delete: del,
    }),
    storage: { from: () => ({ upload, remove }) },
  };
  return { client, insert, update, del, upload };
}

function gameForm(over: Record<string, string | File> = {}) {
  const data: Record<string, string | File> = {
    title: "Elden Ring",
    studio: "FromSoftware",
    release_year: "2022",
    platforms: "PC, PS5",
    genres: "Action RPG",
    review_body: "Un mundo enorme.",
    rating: "9",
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

describe("createGame", () => {
  it("rechaza a un usuario que no es admin", async () => {
    const db = fakeSupabase();
    createClient.mockResolvedValue(db.client);
    requireAdmin.mockRejectedValue(new Error("NEXT_HTTP_ERROR_FALLBACK;404"));

    await expect(createGame(gameForm())).rejects.toThrow();
    expect(db.insert).not.toHaveBeenCalled();
  });

  it("devuelve errores por campo con datos inválidos", async () => {
    const db = fakeSupabase();
    createClient.mockResolvedValue(db.client);

    const result = await createGame(gameForm({ title: "", rating: "11" }));

    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.errors.title).toBeDefined();
      expect(result.errors.rating).toBeDefined();
    }
    expect(db.insert).not.toHaveBeenCalled();
  });

  it("genera un slug único si el título ya existe", async () => {
    const db = fakeSupabase({ taken: ["elden-ring"] });
    createClient.mockResolvedValue(db.client);

    const result = await createGame(gameForm());

    expect(result).toEqual({ ok: true, slug: "elden-ring-2" });
    expect(db.insert).toHaveBeenCalledWith(
      expect.objectContaining({ slug: "elden-ring-2", platforms: ["PC", "PS5"] }),
    );
  });

  it("rechaza una portada que no es imagen", async () => {
    const db = fakeSupabase();
    createClient.mockResolvedValue(db.client);
    const cover = new File(["hola"], "nota.txt", { type: "text/plain" });

    const result = await createGame(gameForm({ cover }));

    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.errors.cover).toBeDefined();
    expect(db.upload).not.toHaveBeenCalled();
    expect(db.insert).not.toHaveBeenCalled();
  });

  it("rechaza una portada de más de 5 MB", async () => {
    const db = fakeSupabase();
    createClient.mockResolvedValue(db.client);
    const cover = new File([new Uint8Array(5 * 1024 * 1024 + 1)], "grande.png", {
      type: "image/png",
    });

    const result = await createGame(gameForm({ cover }));

    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.errors.cover).toBeDefined();
    expect(db.upload).not.toHaveBeenCalled();
  });

  it("sube una portada válida y guarda su ruta", async () => {
    const db = fakeSupabase();
    createClient.mockResolvedValue(db.client);
    const cover = new File([new Uint8Array(100)], "tapa.webp", { type: "image/webp" });

    const result = await createGame(gameForm({ cover }));

    expect(result.ok).toBe(true);
    expect(db.upload).toHaveBeenCalledTimes(1);
    expect(db.insert).toHaveBeenCalledWith(
      expect.objectContaining({ cover_path: expect.stringMatching(/\.webp$/) }),
    );
  });
});

describe("updateGame", () => {
  it("rechaza a un no admin", async () => {
    const db = fakeSupabase();
    createClient.mockResolvedValue(db.client);
    requireAdmin.mockRejectedValue(new Error("NEXT_HTTP_ERROR_FALLBACK;404"));

    await expect(updateGame("id-1", gameForm())).rejects.toThrow();
    expect(db.update).not.toHaveBeenCalled();
  });

  it("no cambia el slug al editar", async () => {
    const db = fakeSupabase();
    createClient.mockResolvedValue(db.client);

    const result = await updateGame("id-1", gameForm({ title: "Elden Ring: Shadow" }));

    expect(result.ok).toBe(true);
    expect(db.update).toHaveBeenCalledWith(
      expect.not.objectContaining({ slug: expect.anything() }),
    );
  });
});

describe("deleteGame", () => {
  it("rechaza a un no admin", async () => {
    const db = fakeSupabase();
    createClient.mockResolvedValue(db.client);
    requireAdmin.mockRejectedValue(new Error("NEXT_HTTP_ERROR_FALLBACK;404"));

    await expect(deleteGame("id-1")).rejects.toThrow();
    expect(db.del).not.toHaveBeenCalled();
  });

  it("borra el juego cuando es admin", async () => {
    const db = fakeSupabase();
    createClient.mockResolvedValue(db.client);

    expect(await deleteGame("id-1")).toEqual({ ok: true });
    expect(db.del).toHaveBeenCalledTimes(1);
  });
});
