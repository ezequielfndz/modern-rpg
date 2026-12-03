import { beforeEach, describe, expect, it, vi } from "vitest";

const createPublicClient = vi.fn();
vi.mock("@/lib/supabase/public", () => ({ createPublicClient: () => createPublicClient() }));

import { getGameBySlug, listSlugs } from "./queries";

beforeEach(() => vi.clearAllMocks());

function clientReturning(data: unknown, spy?: { select?: (c: string) => void; not?: (...a: unknown[]) => void }) {
  const result = { data, error: null };
  const chain: Record<string, unknown> = {
    eq: () => chain,
    order: () => chain,
    not: (...a: unknown[]) => {
      spy?.not?.(...a);
      return chain;
    },
    maybeSingle: async () => result,
    then: (resolve: (v: typeof result) => unknown) => resolve(result),
  };
  createPublicClient.mockReturnValue({
    from: () => ({
      select: (cols: string) => {
        spy?.select?.(cols);
        return chain;
      },
    }),
  });
}

const row = {
  id: "g1",
  slug: "x",
  title: "X",
  studio: "S",
  release_year: 2020,
  platforms: ["PC"],
  genres: ["RPG"],
  rating: null,
  cover_path: null,
  is_placeholder: false,
  from_community: true,
  review_body: null,
};

describe("getGameBySlug", () => {
  it("devuelve null si el juego no existe", async () => {
    clientReturning(null);

    expect(await getGameBySlug("nada")).toBeNull();
  });

  it("trae el usuario que propuso el juego como proposed_by_username", async () => {
    clientReturning({ ...row, proposer: { username: "ezequiel" } });

    const game = await getGameBySlug("x");

    expect(game?.proposed_by_username).toBe("ezequiel");
    expect(game).not.toHaveProperty("proposer");
  });

  it("un juego del editor no tiene proponente", async () => {
    clientReturning({ ...row, from_community: false, rating: 9, proposer: null });

    expect((await getGameBySlug("x"))?.proposed_by_username).toBeNull();
  });

  it("pide el proponente y si es de la comunidad", async () => {
    let columns = "";
    clientReturning(null, { select: (c) => (columns = c) });

    await getGameBySlug("x");

    expect(columns).toContain("from_community");
    expect(columns).toContain("proposer:profiles!proposed_by(username)");
  });
});

describe("listSlugs", () => {
  it("solo incluye juegos con puntaje del editor (los demás no van al sitemap)", async () => {
    const calls: unknown[][] = [];
    clientReturning([{ slug: "a" }, { slug: "b" }], { not: (...a) => calls.push(a) });

    expect(await listSlugs()).toEqual(["a", "b"]);
    expect(calls).toContainEqual(["rating", "is", null]);
  });
});
