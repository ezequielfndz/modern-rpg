import { beforeEach, describe, expect, it, vi } from "vitest";

const requireAdmin = vi.fn();
const createClient = vi.fn();
const revalidatePath = vi.fn();

vi.mock("@/lib/auth/session", () => ({ requireAdmin: () => requireAdmin() }));
vi.mock("@/lib/supabase/server", () => ({ createClient: () => createClient() }));
vi.mock("next/cache", () => ({ revalidatePath: (p: string) => revalidatePath(p) }));

import { approveProposal, rejectProposal } from "./moderation";

// update(cambios).eq(...).eq(...).eq(...).select("id") -> filas actualizadas
function fakeSupabase(opts: { rows?: { id: string }[]; error?: boolean } = {}) {
  const eqs: Array<[string, unknown]> = [];
  const result = { data: opts.rows ?? [{ id: "g1" }], error: opts.error ? { message: "boom" } : null };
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

describe("approveProposal", () => {
  it("si no es admin no hace nada", async () => {
    requireAdmin.mockRejectedValue(new Error("NEXT_NOT_FOUND"));
    const db = fakeSupabase();

    await expect(approveProposal("g1")).rejects.toThrow();
    expect(db.update).not.toHaveBeenCalled();
  });

  it("publica la propuesta y registra quién y cuándo", async () => {
    const db = fakeSupabase();

    const r = await approveProposal("g1");

    expect(r).toEqual({ ok: true });
    expect(db.update).toHaveBeenCalledWith(
      expect.objectContaining({
        status: "published",
        rejection_reason: null,
        reviewed_by: "admin-1",
        reviewed_at: expect.stringMatching(/^\d{4}-\d{2}-\d{2}T/),
      }),
    );
  });

  it("solo actúa sobre propuestas de la comunidad que siguen pendientes", async () => {
    const db = fakeSupabase();

    await approveProposal("g1");

    expect(db.eqs).toContainEqual(["id", "g1"]);
    expect(db.eqs).toContainEqual(["status", "pending"]);
    expect(db.eqs).toContainEqual(["from_community", true]);
  });

  it("si ya no estaba pendiente (otro admin la resolvió) lo avisa", async () => {
    fakeSupabase({ rows: [] });

    expect(await approveProposal("g1")).toEqual({ ok: false, error: "Esa propuesta ya no está pendiente." });
  });

  it("ante un error de base devuelve un mensaje general", async () => {
    fakeSupabase({ error: true });

    expect(await approveProposal("g1")).toEqual({ ok: false, error: "No se pudo aprobar la propuesta." });
  });

  it("refresca el listado público, el sitemap, los aportes y el panel", async () => {
    fakeSupabase();

    await approveProposal("g1");

    for (const p of ["/juegos", "/aportes", "/admin/propuestas"]) {
      expect(revalidatePath).toHaveBeenCalledWith(p);
    }
  });
});

describe("rejectProposal", () => {
  it("si no es admin no hace nada", async () => {
    requireAdmin.mockRejectedValue(new Error("NEXT_NOT_FOUND"));
    const db = fakeSupabase();

    await expect(rejectProposal("g1", "Portada no permitida")).rejects.toThrow();
    expect(db.update).not.toHaveBeenCalled();
  });

  it("sin motivo o con motivo corto falla y no escribe", async () => {
    const db = fakeSupabase();

    for (const reason of ["", "    ", "abc", "  abcd  "]) {
      expect(await rejectProposal("g1", reason)).toEqual({
        ok: false,
        error: "Escribí el motivo del rechazo (entre 5 y 500 caracteres).",
      });
    }
    expect(db.update).not.toHaveBeenCalled();
  });

  it("un motivo de más de 500 caracteres falla", async () => {
    const db = fakeSupabase();

    const r = await rejectProposal("g1", "a".repeat(501));

    expect(r.ok).toBe(false);
    expect(db.update).not.toHaveBeenCalled();
  });

  it("rechaza con el motivo (sin espacios sobrantes) y registra quién y cuándo", async () => {
    const db = fakeSupabase();

    const r = await rejectProposal("g1", "  La portada no cumple las reglas.  ");

    expect(r).toEqual({ ok: true });
    expect(db.update).toHaveBeenCalledWith(
      expect.objectContaining({
        status: "rejected",
        rejection_reason: "La portada no cumple las reglas.",
        reviewed_by: "admin-1",
        reviewed_at: expect.stringMatching(/^\d{4}-\d{2}-\d{2}T/),
      }),
    );
    expect(db.eqs).toContainEqual(["status", "pending"]);
  });

  it("si ya no estaba pendiente lo avisa", async () => {
    fakeSupabase({ rows: [] });

    expect(await rejectProposal("g1", "Motivo válido")).toEqual({
      ok: false,
      error: "Esa propuesta ya no está pendiente.",
    });
  });

  it("refresca los aportes del usuario y el panel", async () => {
    fakeSupabase();

    await rejectProposal("g1", "Motivo válido");

    expect(revalidatePath).toHaveBeenCalledWith("/aportes");
    expect(revalidatePath).toHaveBeenCalledWith("/admin/propuestas");
  });
});
