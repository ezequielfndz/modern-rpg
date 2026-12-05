import { beforeEach, describe, expect, it, vi } from "vitest";

const getCurrentUser = vi.fn();
const createClient = vi.fn();

vi.mock("@/lib/auth/session", () => ({ getCurrentUser: () => getCurrentUser() }));
vi.mock("@/lib/supabase/server", () => ({ createClient: () => createClient() }));

import { awardBadges, getCosmetics, listBadgeCatalog, listUserBadges } from "./queries";

type Call = { eqs: Array<[string, unknown]>; order?: unknown[] };

function fakeSupabase(tables: Record<string, unknown>, rpcResult: { error: unknown } | "throw" = { error: null }) {
  const calls: Record<string, Call> = {};
  const from = vi.fn((table: string) => {
    const c: Call = (calls[table] = { eqs: [] });
    const data = tables[table] ?? [];
    const chain: Record<string, unknown> = {
      eq: (col: string, v: unknown) => (c.eqs.push([col, v]), chain),
      order: (...a: unknown[]) => ((c.order = a), chain),
      maybeSingle: async () => ({ data: Array.isArray(data) ? (data[0] ?? null) : data, error: null }),
      then: (resolve: (v: { data: unknown; error: null }) => unknown) => resolve({ data, error: null }),
    };
    return { select: () => chain };
  });
  const rpc = vi.fn(async () => {
    if (rpcResult === "throw") throw new Error("red caída");
    return rpcResult;
  });
  createClient.mockResolvedValue({ from, rpc });
  return { calls, from, rpc };
}

beforeEach(() => {
  vi.clearAllMocks();
  getCurrentUser.mockResolvedValue({ id: "u1", email: "a@b.c", role: "user" });
});

describe("listBadgeCatalog", () => {
  it("devuelve el catálogo ordenado por sort", async () => {
    const rows = [{ slug: "pionero", name: "Pionero", description: "x", background: "pergamino_dorado", sort: 7, manual: false }];
    const db = fakeSupabase({ badges: rows });

    expect(await listBadgeCatalog()).toEqual(rows);
    expect(db.calls.badges.order).toEqual(["sort", { ascending: true }]);
  });

  it("sin datos devuelve una lista vacía", async () => {
    fakeSupabase({});
    expect(await listBadgeCatalog()).toEqual([]);
  });
});

describe("listUserBadges", () => {
  it("devuelve los slugs ganados con su fecha, de esa persona", async () => {
    const db = fakeSupabase({ user_badges: [{ badge_slug: "pionero", earned_at: "2026-12-01T00:00:00Z" }] });

    expect(await listUserBadges("u9")).toEqual([{ badge_slug: "pionero", earned_at: "2026-12-01T00:00:00Z" }]);
    expect(db.calls.user_badges.eqs).toEqual([["user_id", "u9"]]);
  });
});

describe("getCosmetics", () => {
  it("devuelve la insignia destacada y el fondo", async () => {
    const db = fakeSupabase({ profiles: [{ featured_badge: "pionero", background: "pergamino_dorado" }] });

    expect(await getCosmetics("u9")).toEqual({ featured_badge: "pionero", background: "pergamino_dorado" });
    expect(db.calls.profiles.eqs).toEqual([["id", "u9"]]);
  });

  it("si el perfil no existe devuelve los valores por defecto", async () => {
    fakeSupabase({ profiles: [] });
    expect(await getCosmetics("u9")).toEqual({ featured_badge: null, background: "pergamino" });
  });

  it("un fondo desconocido cae al estándar", async () => {
    fakeSupabase({ profiles: [{ featured_badge: null, background: "rojo" }] });
    expect(await getCosmetics("u9")).toEqual({ featured_badge: null, background: "pergamino" });
  });
});

describe("awardBadges", () => {
  it("llama a la función award_badges de la base", async () => {
    const db = fakeSupabase({});

    await awardBadges();
    expect(db.rpc).toHaveBeenCalledWith("award_badges");
  });

  it("nunca lanza: si la base devuelve un error, sigue", async () => {
    fakeSupabase({}, { error: { code: "XX", message: "boom" } });
    expect(await awardBadges()).toBeUndefined();
  });

  it("nunca lanza: si la llamada se cae, sigue", async () => {
    fakeSupabase({}, "throw");
    expect(await awardBadges()).toBeUndefined();
  });
});
