import { beforeEach, describe, expect, it, vi } from "vitest";

const getCurrentUser = vi.fn();
const createClient = vi.fn();

vi.mock("@/lib/auth/session", () => ({ getCurrentUser: () => getCurrentUser() }));
vi.mock("@/lib/supabase/server", () => ({ createClient: () => createClient() }));
vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));

import { saveProfile, setFavorite } from "./actions";

type DbError = { message: string; code?: string };

// Supabase falso: solo las llamadas que usan las acciones. Cada escritura queda anotada.
function fakeSupabase(opts: { existingFavorite?: boolean; writeError?: DbError } = {}) {
  const update = vi.fn();
  const insert = vi.fn();
  const del = vi.fn();
  const result = () => ({ error: opts.writeError ?? null });

  // .eq(...).eq(...) que al final se puede esperar con await.
  const writable = () => {
    const chain: {
      eq: () => typeof chain;
      then: (ok: (v: unknown) => unknown, fail: (e: unknown) => unknown) => Promise<unknown>;
    } = {
      eq: () => chain,
      then: (ok, fail) => Promise.resolve(result()).then(ok, fail),
    };
    return chain;
  };

  const client = {
    from: (table: string) => ({
      select: () => {
        const chain = {
          eq: () => chain,
          maybeSingle: async () => ({
            data: opts.existingFavorite ? { category: "historia" } : null,
            error: null,
          }),
        };
        return chain;
      },
      update: (values: unknown) => {
        update(table, values);
        return writable();
      },
      insert: async (values: unknown) => {
        insert(table, values);
        return result();
      },
      delete: () => {
        del(table);
        return writable();
      },
    }),
  };
  return { client, update, insert, del };
}

function profileForm(over: { [key: string]: string | string[] } = {}) {
  const data: { [key: string]: string | string[] } = {
    display_name: "Ezequiel F.",
    username: "ezequiel",
    bio: "Fan de los JRPG.",
    favorite_characters: ["Aerith"],
    ...over,
  };
  const fd = new FormData();
  for (const [key, value] of Object.entries(data)) {
    for (const item of Array.isArray(value) ? value : [value]) fd.append(key, item);
  }
  return fd;
}

const user = { id: "u1", email: "u@u.com", role: "user" as const };
const GAME_ID = "c0000000-0000-4000-8000-000000000001";

beforeEach(() => {
  vi.clearAllMocks();
  getCurrentUser.mockResolvedValue(user);
});

describe("saveProfile", () => {
  it("rechaza si no hay sesión", async () => {
    const db = fakeSupabase();
    createClient.mockResolvedValue(db.client);
    getCurrentUser.mockResolvedValue(null);

    const result = await saveProfile(profileForm());

    expect(result.ok).toBe(false);
    expect(db.update).not.toHaveBeenCalled();
  });

  it("devuelve errores por campo y no escribe si los datos son inválidos", async () => {
    const db = fakeSupabase();
    createClient.mockResolvedValue(db.client);

    const result = await saveProfile(profileForm({ username: "ab", display_name: "x" }));

    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(Object.keys(result.errors).sort()).toEqual(["display_name", "username"]);
    }
    expect(db.update).not.toHaveBeenCalled();
  });

  it("guarda los datos limpios y devuelve el usuario", async () => {
    const db = fakeSupabase();
    createClient.mockResolvedValue(db.client);

    const result = await saveProfile(
      profileForm({
        display_name: "  Ezequiel F. ",
        username: "Ezequiel",
        bio: "",
        favorite_characters: ["Aerith", "  ", "aerith", "Geralt"],
      }),
    );

    expect(result).toEqual({ ok: true, username: "ezequiel" });
    expect(db.update).toHaveBeenCalledTimes(1);
    expect(db.update).toHaveBeenCalledWith("profiles", {
      display_name: "Ezequiel F.",
      username: "ezequiel",
      bio: null,
      favorite_characters: ["Aerith", "Geralt"],
    });
  });

  it("avisa claramente si el usuario ya está en uso", async () => {
    const db = fakeSupabase({ writeError: { message: "duplicate", code: "23505" } });
    createClient.mockResolvedValue(db.client);

    const result = await saveProfile(profileForm());

    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.errors.username).toEqual(["Ese usuario ya está en uso."]);
  });

  it("ante otro error de base devuelve un mensaje general", async () => {
    const db = fakeSupabase({ writeError: { message: "boom" } });
    createClient.mockResolvedValue(db.client);

    const result = await saveProfile(profileForm());

    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.errors.form?.length).toBe(1);
  });
});

describe("setFavorite", () => {
  it("rechaza si no hay sesión", async () => {
    const db = fakeSupabase();
    createClient.mockResolvedValue(db.client);
    getCurrentUser.mockResolvedValue(null);

    const result = await setFavorite("historia", GAME_ID);

    expect(result.ok).toBe(false);
    expect(db.insert).not.toHaveBeenCalled();
    expect(db.update).not.toHaveBeenCalled();
  });

  it("rechaza una categoría que no existe", async () => {
    const db = fakeSupabase();
    createClient.mockResolvedValue(db.client);

    const result = await setFavorite("personajes", GAME_ID);

    expect(result.ok).toBe(false);
    expect(db.insert).not.toHaveBeenCalled();
  });

  it("rechaza un id de juego con formato inválido", async () => {
    const db = fakeSupabase();
    createClient.mockResolvedValue(db.client);

    const result = await setFavorite("historia", "no-es-un-uuid");

    expect(result.ok).toBe(false);
    expect(db.insert).not.toHaveBeenCalled();
  });

  it("crea el favorito si la categoría estaba vacía", async () => {
    const db = fakeSupabase({ existingFavorite: false });
    createClient.mockResolvedValue(db.client);

    const result = await setFavorite("mundo", GAME_ID);

    expect(result.ok).toBe(true);
    expect(db.insert).toHaveBeenCalledWith("favorite_games", {
      user_id: "u1",
      category: "mundo",
      game_id: GAME_ID,
    });
    expect(db.update).not.toHaveBeenCalled();
  });

  it("cambia el juego si la categoría ya tenía favorito", async () => {
    const db = fakeSupabase({ existingFavorite: true });
    createClient.mockResolvedValue(db.client);

    const result = await setFavorite("historia", GAME_ID);

    expect(result.ok).toBe(true);
    expect(db.update).toHaveBeenCalledWith("favorite_games", { game_id: GAME_ID });
    expect(db.insert).not.toHaveBeenCalled();
  });

  it("con null quita el favorito", async () => {
    const db = fakeSupabase({ existingFavorite: true });
    createClient.mockResolvedValue(db.client);

    const result = await setFavorite("historia", null);

    expect(result.ok).toBe(true);
    expect(db.del).toHaveBeenCalledWith("favorite_games");
  });

  it("avisa si el juego no existe", async () => {
    const db = fakeSupabase({ writeError: { message: "fk", code: "23503" } });
    createClient.mockResolvedValue(db.client);

    const result = await setFavorite("historia", GAME_ID);

    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.error).toBe("Ese juego no existe.");
  });
});
