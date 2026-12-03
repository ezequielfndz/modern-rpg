import { beforeEach, describe, expect, it, vi } from "vitest";

const getCurrentUser = vi.fn();
const createClient = vi.fn();
const revalidatePath = vi.fn();

vi.mock("@/lib/auth/session", () => ({ getCurrentUser: () => getCurrentUser() }));
vi.mock("@/lib/supabase/server", () => ({ createClient: () => createClient() }));
vi.mock("next/cache", () => ({ revalidatePath: (p: string) => revalidatePath(p) }));

import { reportContent } from "./actions";

function fakeSupabase(code?: string) {
  const insert = vi.fn(async () => ({ error: code ? { code, message: "boom" } : null }));
  createClient.mockResolvedValue({ from: () => ({ insert }) });
  return { insert };
}

const input = {
  target_type: "review",
  target_id: "d0000000-0000-0000-0000-000000000001",
  reason: "spam",
  details: "Es publicidad.",
};

beforeEach(() => {
  vi.clearAllMocks();
  getCurrentUser.mockResolvedValue({ id: "u1", email: "a@b.c", role: "user" });
});

describe("reportContent", () => {
  it("sin sesión no escribe nada", async () => {
    getCurrentUser.mockResolvedValue(null);
    const db = fakeSupabase();

    expect(await reportContent(input)).toEqual({ ok: false, error: "Tenés que iniciar sesión para reportar." });
    expect(db.insert).not.toHaveBeenCalled();
  });

  it("con datos inválidos no escribe nada", async () => {
    const db = fakeSupabase();

    for (const bad of [
      { ...input, reason: "aburrido" },
      { ...input, target_type: "usuario" },
      { ...input, target_id: "xxx" },
      { ...input, details: "a".repeat(501) },
    ]) {
      const r = await reportContent(bad);
      expect(r.ok).toBe(false);
    }
    expect(db.insert).not.toHaveBeenCalled();
  });

  it("guarda el reporte con el motivo y el detalle", async () => {
    const db = fakeSupabase();

    expect(await reportContent(input)).toEqual({ ok: true });
    expect(db.insert).toHaveBeenCalledWith({
      target_type: "review",
      target_id: "d0000000-0000-0000-0000-000000000001",
      reason: "spam",
      details: "Es publicidad.",
    });
  });

  it("el detalle es opcional", async () => {
    const db = fakeSupabase();

    await reportContent({ ...input, details: "" });

    expect(db.insert).toHaveBeenCalledWith(expect.objectContaining({ details: null }));
  });

  it("si ya lo había reportado, lo dice", async () => {
    fakeSupabase("23505");

    expect(await reportContent(input)).toEqual({ ok: false, error: "Ya lo reportaste." });
  });

  it("si el contenido ya no existe, lo dice", async () => {
    fakeSupabase("23503");

    expect(await reportContent(input)).toEqual({ ok: false, error: "Ese contenido ya no existe." });
  });

  it("ante otro error devuelve un mensaje general", async () => {
    fakeSupabase("XX000");

    expect(await reportContent(input)).toEqual({
      ok: false,
      error: "No se pudo enviar el reporte. Intentá de nuevo.",
    });
  });

  it("avisa al panel de reportes", async () => {
    fakeSupabase();

    await reportContent(input);

    expect(revalidatePath).toHaveBeenCalledWith("/admin/reportes");
  });
});
