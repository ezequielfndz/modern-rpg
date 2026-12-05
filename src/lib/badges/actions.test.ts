import { beforeEach, describe, expect, it, vi } from "vitest";

const getCurrentUser = vi.fn();
const createClient = vi.fn();
const revalidatePath = vi.fn();

vi.mock("@/lib/auth/session", () => ({ getCurrentUser: () => getCurrentUser() }));
vi.mock("@/lib/supabase/server", () => ({ createClient: () => createClient() }));
vi.mock("next/cache", () => ({ revalidatePath: (p: string) => revalidatePath(p) }));

import { saveCosmetics } from "./actions";

function fakeSupabase(code?: string) {
  const eq = vi.fn(async () => ({ error: code ? { code, message: "boom" } : null }));
  const update = vi.fn(() => ({ eq }));
  const from = vi.fn(() => ({ update }));
  createClient.mockResolvedValue({ from });
  return { eq, update, from };
}

beforeEach(() => {
  vi.clearAllMocks();
  getCurrentUser.mockResolvedValue({ id: "u1", email: "a@b.c", role: "user" });
});

describe("saveCosmetics", () => {
  it("sin sesión no escribe nada", async () => {
    getCurrentUser.mockResolvedValue(null);
    const db = fakeSupabase();

    expect(await saveCosmetics({ featured_badge: null, background: "pergamino" })).toEqual({
      ok: false,
      error: "Tenés que iniciar sesión.",
    });
    expect(db.update).not.toHaveBeenCalled();
  });

  it("un fondo que no existe no llega a la base", async () => {
    const db = fakeSupabase();

    const r = await saveCosmetics({ featured_badge: null, background: "rojo" });
    expect(r.ok).toBe(false);
    expect(db.update).not.toHaveBeenCalled();
  });

  it("una insignia con formato raro no llega a la base", async () => {
    const db = fakeSupabase();

    const r = await saveCosmetics({ featured_badge: "'; drop table x;--", background: "pergamino" });
    expect(r.ok).toBe(false);
    expect(db.update).not.toHaveBeenCalled();
  });

  it("actualiza solo los dos campos, del perfil propio", async () => {
    const db = fakeSupabase();

    expect(await saveCosmetics({ featured_badge: "pionero", background: "pergamino_dorado" })).toEqual({ ok: true });
    expect(db.from).toHaveBeenCalledWith("profiles");
    expect(db.update).toHaveBeenCalledWith({ featured_badge: "pionero", background: "pergamino_dorado" });
    expect(db.eq).toHaveBeenCalledWith("id", "u1");
  });

  it("permite quitar la insignia destacada", async () => {
    const db = fakeSupabase();

    expect(await saveCosmetics({ featured_badge: null, background: "pergamino" })).toEqual({ ok: true });
    expect(db.update).toHaveBeenCalledWith({ featured_badge: null, background: "pergamino" });
  });

  it("traduce BD001 y BD002", async () => {
    fakeSupabase("BD001");
    expect(await saveCosmetics({ featured_badge: "pionero", background: "pergamino" })).toEqual({
      ok: false,
      error: "Esa insignia todavía no es tuya.",
    });

    fakeSupabase("BD002");
    expect(await saveCosmetics({ featured_badge: null, background: "aurora" })).toEqual({
      ok: false,
      error: "Ese fondo todavía está bloqueado.",
    });
  });

  it("un error desconocido da un mensaje genérico", async () => {
    fakeSupabase("XX000");
    expect(await saveCosmetics({ featured_badge: null, background: "pergamino" })).toEqual({
      ok: false,
      error: "No se pudo guardar. Intentá de nuevo.",
    });
  });

  it("al guardar refresca el perfil propio y los perfiles públicos", async () => {
    fakeSupabase();
    await saveCosmetics({ featured_badge: null, background: "pergamino" });

    expect(revalidatePath).toHaveBeenCalledWith("/perfil");
    expect(revalidatePath).toHaveBeenCalledWith("/u/[username]");
  });
});
