import { beforeEach, describe, expect, it, vi } from "vitest";

const requireAdmin = vi.fn();
const createClient = vi.fn();
const revalidatePath = vi.fn();

vi.mock("@/lib/auth/session", () => ({ requireAdmin: () => requireAdmin() }));
vi.mock("@/lib/supabase/server", () => ({ createClient: () => createClient() }));
vi.mock("next/cache", () => ({ revalidatePath: (p: string) => revalidatePath(p) }));

import { dismissReport, resolveReport } from "./moderation";

function fakeSupabase(opts: { rows?: { id: string }[]; error?: boolean } = {}) {
  const eqs: Array<[string, unknown]> = [];
  const result = { data: opts.rows ?? [{ id: "r1" }], error: opts.error ? { message: "boom" } : null };
  const chain: Record<string, unknown> = {
    eq: (c: string, v: unknown) => {
      eqs.push([c, v]);
      return chain;
    },
    select: async () => result,
  };
  const update = vi.fn(() => chain);
  createClient.mockResolvedValue({ from: () => ({ update }) });
  return { update, eqs };
}

beforeEach(() => {
  vi.clearAllMocks();
  requireAdmin.mockResolvedValue({ id: "admin-1", email: "a@a.com", role: "admin" });
});

describe.each([
  ["resolveReport", resolveReport, "resolved"],
  ["dismissReport", dismissReport, "dismissed"],
] as const)("%s", (_name, action, status) => {
  it("si no es admin no hace nada", async () => {
    requireAdmin.mockRejectedValue(new Error("NEXT_NOT_FOUND"));
    const db = fakeSupabase();

    await expect(action("r1")).rejects.toThrow();
    expect(db.update).not.toHaveBeenCalled();
  });

  it(`marca el reporte como ${status} y registra quién y cuándo`, async () => {
    const db = fakeSupabase();

    expect(await action("r1")).toEqual({ ok: true });
    expect(db.update).toHaveBeenCalledWith({
      status,
      resolved_by: "admin-1",
      resolved_at: expect.stringMatching(/^\d{4}-\d{2}-\d{2}T/),
    });
    expect(db.eqs).toContainEqual(["id", "r1"]);
    expect(db.eqs).toContainEqual(["status", "open"]);
  });

  it("si otro admin ya lo resolvió, lo avisa", async () => {
    fakeSupabase({ rows: [] });

    expect(await action("r1")).toEqual({ ok: false, error: "Ese reporte ya fue resuelto." });
  });

  it("ante un error de base devuelve un mensaje general", async () => {
    fakeSupabase({ error: true });

    expect(await action("r1")).toEqual({ ok: false, error: "No se pudo actualizar el reporte." });
  });

  it("refresca el panel", async () => {
    fakeSupabase();

    await action("r1");

    expect(revalidatePath).toHaveBeenCalledWith("/admin/reportes");
  });
});
