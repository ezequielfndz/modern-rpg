import { beforeEach, describe, expect, it, vi } from "vitest";

const getCurrentUser = vi.fn();
const createClient = vi.fn();

vi.mock("@/lib/auth/session", () => ({ getCurrentUser: () => getCurrentUser() }));
vi.mock("@/lib/supabase/server", () => ({ createClient: () => createClient() }));

import { getFeaturedReview, getMyVote, listWeekCandidates, listWinners, listWinningReviewIds } from "./queries";
import { weekStartInstant, weekStartOf } from "./week";

type Tables = Record<string, unknown>;
type Call = { eqs: Array<[string, unknown]>; ins: Array<[string, unknown[]]>; gtes: Array<[string, unknown]>; order?: unknown[]; limit?: number };

// Cada tabla devuelve sus datos; guarda cómo se la consultó. Soporta maybeSingle() para una fila.
function fakeSupabase(tables: Tables) {
  const calls: Record<string, Call> = {};
  const from = vi.fn((table: string) => {
    const c: Call = (calls[table] = { eqs: [], ins: [], gtes: [] });
    const data = tables[table] ?? [];
    const chain: Record<string, unknown> = {
      eq: (col: string, v: unknown) => (c.eqs.push([col, v]), chain),
      in: (col: string, v: unknown[]) => (c.ins.push([col, v]), chain),
      gte: (col: string, v: unknown) => (c.gtes.push([col, v]), chain),
      order: (...a: unknown[]) => ((c.order = a), chain),
      limit: (n: number) => ((c.limit = n), chain),
      maybeSingle: async () => ({ data: Array.isArray(data) ? (data[0] ?? null) : data, error: null }),
      then: (resolve: (v: { data: unknown; error: null }) => unknown) => resolve({ data, error: null }),
    };
    return { select: () => chain };
  });
  createClient.mockResolvedValue({ from });
  return { calls, from };
}

const review = (id: string, extra = {}) => ({
  id,
  user_id: "u9",
  body: "Una reseña con más de veinte caracteres.",
  rating: 8,
  created_at: "2026-12-02T15:00:00Z",
  profiles: { username: "ana" },
  games: { slug: "elden-ring", title: "Elden Ring" },
  ...extra,
});

beforeEach(() => {
  vi.clearAllMocks();
  getCurrentUser.mockResolvedValue({ id: "u1", email: "a@b.c", role: "user" });
});

describe("getMyVote", () => {
  it("sin sesión devuelve null y no consulta", async () => {
    getCurrentUser.mockResolvedValue(null);
    const db = fakeSupabase({});

    expect(await getMyVote()).toBeNull();
    expect(db.from).not.toHaveBeenCalled();
  });

  it("busca el voto de la semana en curso", async () => {
    const db = fakeSupabase({ review_votes: [{ review_id: "r1" }] });

    expect(await getMyVote()).toEqual({ review_id: "r1" });
    expect(db.calls.review_votes.eqs).toContainEqual(["week_start", weekStartOf()]);
  });

  it("devuelve null si todavía no votó", async () => {
    fakeSupabase({ review_votes: [] });

    expect(await getMyVote()).toBeNull();
  });
});

describe("listWeekCandidates", () => {
  it("trae solo reseñas de esta semana de juegos publicados, las nuevas primero", async () => {
    const db = fakeSupabase({ reviews: [review("r1")] });

    await listWeekCandidates();

    expect(db.calls.reviews.gtes).toContainEqual(["created_at", weekStartInstant(weekStartOf())]);
    expect(db.calls.reviews.eqs).toContainEqual(["games.status", "published"]);
    expect(db.calls.reviews.order).toEqual(["created_at", { ascending: false }]);
  });

  it("arma cada candidata con autor y juego, sin conteo de votos", async () => {
    fakeSupabase({ reviews: [review("r1")] });

    const [c] = await listWeekCandidates();

    expect(c).toEqual({
      id: "r1",
      user_id: "u9",
      body: "Una reseña con más de veinte caracteres.",
      rating: 8,
      created_at: "2026-12-02T15:00:00Z",
      author: { username: "ana" },
      game: { slug: "elden-ring", title: "Elden Ring" },
    });
    expect(c).not.toHaveProperty("vote_count");
  });
});

describe("listWinners", () => {
  it("pide la vista de ganadoras de la más reciente a la más vieja, con límite", async () => {
    const db = fakeSupabase({ weekly_winners: [] });

    expect(await listWinners(5)).toEqual([]);

    expect(db.calls.weekly_winners.order).toEqual(["week_start", { ascending: false }]);
    expect(db.calls.weekly_winners.limit).toBe(5);
    expect(db.from).not.toHaveBeenCalledWith("reviews");
  });

  it("une cada ganadora con su reseña, su autor y su juego", async () => {
    fakeSupabase({
      weekly_winners: [{ week_start: "2026-11-23", review_id: "r1", vote_count: 4 }],
      reviews: [review("r1")],
    });

    const [w] = await listWinners();

    expect(w.week_start).toBe("2026-11-23");
    expect(w.vote_count).toBe(4);
    expect(w.review.author).toEqual({ username: "ana" });
    expect(w.review.game).toEqual({ slug: "elden-ring", title: "Elden Ring" });
  });

  it("salta una ganadora cuya reseña ya no se encuentra", async () => {
    fakeSupabase({
      weekly_winners: [
        { week_start: "2026-11-30", review_id: "r9", vote_count: 3 },
        { week_start: "2026-11-23", review_id: "r1", vote_count: 4 },
      ],
      reviews: [review("r1")],
    });

    const result = await listWinners();

    expect(result.map((w) => w.week_start)).toEqual(["2026-11-23"]);
  });
});

describe("getFeaturedReview", () => {
  it("es la ganadora de la última semana cerrada", async () => {
    fakeSupabase({
      weekly_winners: [{ week_start: "2026-11-23", review_id: "r1", vote_count: 4 }],
      reviews: [review("r1")],
    });

    expect((await getFeaturedReview())?.review.id).toBe("r1");
  });

  it("devuelve null si nunca hubo una", async () => {
    fakeSupabase({ weekly_winners: [] });

    expect(await getFeaturedReview()).toBeNull();
  });
});

describe("listWinningReviewIds", () => {
  it("sin reseñas no consulta", async () => {
    const db = fakeSupabase({});

    expect((await listWinningReviewIds([])).size).toBe(0);
    expect(db.from).not.toHaveBeenCalled();
  });

  it("devuelve cuáles de esas reseñas ganaron alguna semana", async () => {
    const db = fakeSupabase({ weekly_winners: [{ review_id: "r2" }] });

    const ids = await listWinningReviewIds(["r1", "r2"]);

    expect([...ids]).toEqual(["r2"]);
    expect(db.calls.weekly_winners.ins).toContainEqual(["review_id", ["r1", "r2"]]);
  });
});
