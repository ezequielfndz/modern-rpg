import { beforeEach, describe, expect, it, vi } from "vitest";

const requireAdmin = vi.fn();
const createClient = vi.fn();
const revalidatePath = vi.fn();

vi.mock("@/lib/auth/session", () => ({ requireAdmin: () => requireAdmin() }));
vi.mock("@/lib/supabase/server", () => ({ createClient: () => createClient() }));
vi.mock("next/cache", () => ({ revalidatePath: (p: string) => revalidatePath(p) }));

import { setReplyHidden, setThreadClosed, setThreadHidden } from "./moderation";

const ID = "e0000000-0000-0000-0000-000000000001";

function fakeSupabase({ code, rows = [{ id: ID }] }: { code?: string; rows?: unknown[] } = {}) {
  const error = code ? { code, message: "boom" } : null;
  const select = vi.fn(async () => ({ data: error ? null : rows, error }));
  const eq = vi.fn(() => ({ select }));
  const update = vi.fn(() => ({ eq }));
  const from = vi.fn(() => ({ update }));
  createClient.mockResolvedValue({ from });
  return { from, update, eq, select };
}

beforeEach(() => {
  vi.clearAllMocks();
  requireAdmin.mockResolvedValue({ id: "a1", email: "a@b.c", role: "admin" });
});

// Las tres acciones comparten reglas: solo administración, id válido, un booleano y avisar si no cambió nada.
describe.each([
  ["setThreadHidden", setThreadHidden, "threads", "hidden"],
  ["setThreadClosed", setThreadClosed, "threads", "closed"],
  ["setReplyHidden", setReplyHidden, "thread_replies", "hidden"],
] as const)("%s", (_name, action, table, column) => {
  it("si no es administrador no toca la base", async () => {
    requireAdmin.mockRejectedValue(new Error("NEXT_NOT_FOUND"));
    const db = fakeSupabase();

    await expect(action(ID, true)).rejects.toThrow();
    expect(db.update).not.toHaveBeenCalled();
  });

  it("un id mal formado o un valor que no es booleano no llegan a la base", async () => {
    const db = fakeSupabase();

    expect((await action("no-es-un-id", true)).ok).toBe(false);
    expect((await action(ID, "si" as never)).ok).toBe(false);
    expect(db.update).not.toHaveBeenCalled();
  });

  it("actualiza solo esa columna de esa fila, en ambos sentidos", async () => {
    const db = fakeSupabase();

    expect(await action(ID, true)).toEqual({ ok: true });
    expect(db.from).toHaveBeenCalledWith(table);
    expect(db.update).toHaveBeenLastCalledWith({ [column]: true });
    expect(db.eq).toHaveBeenLastCalledWith("id", ID);

    expect(await action(ID, false)).toEqual({ ok: true });
    expect(db.update).toHaveBeenLastCalledWith({ [column]: false });
  });

  it("si no cambió ninguna fila (ya no existe) o la base falla, avisa", async () => {
    fakeSupabase({ rows: [] });
    expect(await action(ID, true)).toEqual({ ok: false, error: "No se pudo actualizar. Puede que ya no exista." });

    fakeSupabase({ code: "XX000" });
    expect(await action(ID, true)).toEqual({ ok: false, error: "No se pudo actualizar. Puede que ya no exista." });
  });

  it("al terminar bien actualiza el panel, las listas y el hilo", async () => {
    fakeSupabase();

    await action(ID, true);

    expect(revalidatePath).toHaveBeenCalledWith("/admin/reportes");
    expect(revalidatePath).toHaveBeenCalledWith("/discusiones");
    expect(revalidatePath).toHaveBeenCalledWith("/sugerencias");
    expect(revalidatePath).toHaveBeenCalledWith(table === "threads" ? `/discusiones/${ID}` : "/discusiones/[id]");
  });

  it("si falla no actualiza nada", async () => {
    fakeSupabase({ rows: [] });

    await action(ID, true);

    expect(revalidatePath).not.toHaveBeenCalled();
  });
});
