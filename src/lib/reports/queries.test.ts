import { beforeEach, describe, expect, it, vi } from "vitest";

const requireAdmin = vi.fn();
const createClient = vi.fn();

vi.mock("@/lib/auth/session", () => ({ requireAdmin: () => requireAdmin() }));
vi.mock("@/lib/supabase/server", () => ({ createClient: () => createClient() }));

import { listOpenReports } from "./queries";

beforeEach(() => {
  vi.clearAllMocks();
  requireAdmin.mockResolvedValue({ id: "admin-1", email: "a@a.com", role: "admin" });
});

type Tables = Record<string, unknown[]>;

function fakeSupabase(tables: Tables) {
  const calls: Record<string, { eqs: Array<[string, unknown]>; ins: Array<[string, unknown[]]>; order?: unknown[] }> = {};
  createClient.mockResolvedValue({
    from: (table: string) => {
      const c = (calls[table] = { eqs: [], ins: [] } as (typeof calls)[string]);
      const result = { data: tables[table] ?? [], error: null };
      const chain: Record<string, unknown> = {
        eq: (col: string, v: unknown) => {
          c.eqs.push([col, v]);
          return chain;
        },
        in: (col: string, v: unknown[]) => {
          c.ins.push([col, v]);
          return chain;
        },
        order: (...a: unknown[]) => {
          c.order = a;
          return chain;
        },
        then: (resolve: (v: typeof result) => unknown) => resolve(result),
      };
      return { select: () => chain };
    },
  });
  return calls;
}

const base = { details: null, created_at: "2026-12-02T10:00:00Z", reporter: { username: "ana" } };

describe("listOpenReports", () => {
  it("exige ser admin", async () => {
    requireAdmin.mockRejectedValue(new Error("NEXT_NOT_FOUND"));

    await expect(listOpenReports()).rejects.toThrow();
    expect(createClient).not.toHaveBeenCalled();
  });

  it("sin reportes devuelve una lista vacía y no consulta el contenido", async () => {
    const calls = fakeSupabase({ reports: [] });

    expect(await listOpenReports()).toEqual([]);
    expect(calls.games).toBeUndefined();
    expect(calls.reviews).toBeUndefined();
    expect(calls.threads).toBeUndefined();
    expect(calls.thread_replies).toBeUndefined();
  });

  it("pide solo los abiertos, del más viejo al más nuevo", async () => {
    const calls = fakeSupabase({ reports: [] });

    await listOpenReports();

    expect(calls.reports.eqs).toContainEqual(["status", "open"]);
    expect(calls.reports.order).toEqual(["created_at", { ascending: true }]);
  });

  it("arma el reporte de un juego con su título y enlace", async () => {
    const calls = fakeSupabase({
      reports: [{ ...base, id: "r1", target_type: "game", target_id: "g1", reason: "derechos" }],
      games: [{ id: "g1", slug: "chrono", title: "Chrono Trigger" }],
    });

    const [report] = await listOpenReports();

    expect(report.target).toEqual({ title: "Chrono Trigger", href: "/juegos/chrono", excerpt: null });
    expect(report.reporter).toEqual({ username: "ana" });
    expect(calls.games.ins).toContainEqual(["id", ["g1"]]);
  });

  it("arma el reporte de una reseña con autor, juego y un extracto", async () => {
    fakeSupabase({
      reports: [{ ...base, id: "r2", target_type: "review", target_id: "v1", reason: "spam" }],
      reviews: [
        {
          id: "v1",
          body: "x".repeat(400),
          profiles: { username: "beto" },
          games: { slug: "chrono", title: "Chrono Trigger" },
        },
      ],
    });

    const [report] = await listOpenReports();

    expect(report.target?.title).toBe("Reseña de @beto en Chrono Trigger");
    expect(report.target?.href).toBe("/juegos/chrono");
    expect(report.target?.excerpt?.length).toBeLessThanOrEqual(301);
  });

  it("arma el reporte de un hilo con su autor, título y un extracto", async () => {
    const calls = fakeSupabase({
      reports: [{ ...base, id: "r4", target_type: "thread", target_id: "t1", reason: "spam" }],
      threads: [{ id: "t1", title: "Guía de inicio", body: "y".repeat(400), hidden: false, closed: true, profiles: { username: "beto" } }],
    });

    const [report] = await listOpenReports();

    expect(calls.threads.ins).toContainEqual(["id", ["t1"]]);
    expect(report.target?.title).toBe("Hilo de @beto: Guía de inicio");
    expect(report.target?.href).toBe("/discusiones/t1");
    expect(report.target?.excerpt?.length).toBeLessThanOrEqual(301);
    expect(report.target?.moderation).toEqual({ kind: "thread", id: "t1", hidden: false, closed: true });
  });

  it("arma el reporte de una respuesta con su hilo y un enlace a la respuesta", async () => {
    const calls = fakeSupabase({
      reports: [{ ...base, id: "r5", target_type: "reply", target_id: "p1", reason: "otro" }],
      thread_replies: [
        { id: "p1", thread_id: "t1", body: "Una respuesta", hidden: true, profiles: { username: "carla" }, threads: { title: "Guía de inicio" } },
      ],
    });

    const [report] = await listOpenReports();

    expect(calls.thread_replies.ins).toContainEqual(["id", ["p1"]]);
    expect(report.target).toEqual({
      title: "Respuesta de @carla en Guía de inicio",
      href: "/discusiones/t1#respuesta-p1",
      excerpt: "Una respuesta",
      moderation: { kind: "reply", id: "p1", hidden: true },
    });
  });

  it("los reportes de juegos y reseñas no llevan datos de moderación", async () => {
    fakeSupabase({
      reports: [
        { ...base, id: "r8", target_type: "game", target_id: "g1", reason: "otro" },
        { ...base, id: "r9", target_type: "review", target_id: "v1", reason: "otro" },
      ],
      games: [{ id: "g1", slug: "chrono", title: "Chrono Trigger" }],
      reviews: [{ id: "v1", body: "x", profiles: { username: "beto" }, games: { slug: "chrono", title: "Chrono Trigger" } }],
    });

    const result = await listOpenReports();

    expect(result.map((r) => r.target?.moderation)).toEqual([undefined, undefined]);
  });

  it("los reportes de hilos y respuestas cuyo contenido ya no existe quedan con target null", async () => {
    fakeSupabase({
      reports: [
        { ...base, id: "r6", target_type: "thread", target_id: "borrado", reason: "otro" },
        { ...base, id: "r7", target_type: "reply", target_id: "borrada", reason: "otro" },
      ],
      threads: [],
      thread_replies: [],
    });

    const result = await listOpenReports();

    expect(result.map((r) => r.target)).toEqual([null, null]);
  });

  it("si el contenido ya no existe, el reporte sigue y target es null", async () => {
    fakeSupabase({
      reports: [{ ...base, id: "r3", target_type: "review", target_id: "borrada", reason: "otro" }],
      reviews: [],
    });

    const [report] = await listOpenReports();

    expect(report.id).toBe("r3");
    expect(report.target).toBeNull();
  });
});
