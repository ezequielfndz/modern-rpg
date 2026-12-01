import { beforeEach, describe, expect, it, vi } from "vitest";

const createPublicClient = vi.fn();
vi.mock("@/lib/supabase/public", () => ({ createPublicClient: () => createPublicClient() }));

import { getProfileByUsername, listFavorites } from "./queries";

beforeEach(() => vi.clearAllMocks());

describe("getProfileByUsername", () => {
  it("con un usuario de formato inválido devuelve null sin consultar la base", async () => {
    const profile = await getProfileByUsername("Mayusculas Raras");

    expect(profile).toBeNull();
    expect(createPublicClient).not.toHaveBeenCalled();
  });

  it("devuelve null si el perfil no existe", async () => {
    createPublicClient.mockReturnValue({
      from: () => ({
        select: () => ({ eq: () => ({ maybeSingle: async () => ({ data: null, error: null }) }) }),
      }),
    });

    expect(await getProfileByUsername("nadie")).toBeNull();
  });
});

describe("listFavorites", () => {
  it("ordena por categoría, ignora las desconocidas y acepta el juego como objeto o lista", async () => {
    const game = (slug: string) => ({ slug, title: slug, cover_path: null });
    createPublicClient.mockReturnValue({
      from: () => ({
        select: () => ({
          eq: async () => ({
            data: [
              { category: "mundo", games: game("a") },
              { category: "personajes", games: game("x") },
              { category: "historia", games: [game("b")] },
              { category: "banda_sonora", games: null },
            ],
            error: null,
          }),
        }),
      }),
    });

    const favorites = await listFavorites("u1");

    expect(favorites.map((f) => [f.category, f.game.slug])).toEqual([
      ["historia", "b"],
      ["mundo", "a"],
    ]);
  });
});
