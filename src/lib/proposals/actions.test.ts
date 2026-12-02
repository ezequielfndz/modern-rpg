import { beforeEach, describe, expect, it, vi } from "vitest";

const getCurrentUser = vi.fn();
const createClient = vi.fn();
const revalidatePath = vi.fn();

vi.mock("@/lib/auth/session", () => ({ getCurrentUser: () => getCurrentUser() }));
vi.mock("@/lib/supabase/server", () => ({ createClient: () => createClient() }));
vi.mock("next/cache", () => ({ revalidatePath: (p: string) => revalidatePath(p) }));

import { proposeGame, updateProposal } from "./actions";

type Opts = {
  existingSlug?: boolean;
  insertCode?: string;
  current?: { proposed_by: string; status: string; cover_path: string | null } | null;
};

function fakeSupabase(opts: Opts = {}) {
  const insert = vi.fn(async () => ({
    error: opts.insertCode ? { code: opts.insertCode, message: "boom" } : null,
  }));
  const updateEq = vi.fn(async () => ({ error: null }));
  const update = vi.fn(() => ({ eq: updateEq }));
  const upload = vi.fn(async () => ({ error: null }));
  const remove = vi.fn(async () => ({ error: null }));
  const client = {
    from: () => ({
      select: () => ({
        eq: () => ({
          maybeSingle: async () => ({
            data: opts.current !== undefined ? opts.current : opts.existingSlug ? { slug: "x" } : null,
            error: null,
          }),
        }),
      }),
      insert,
      update,
    }),
    storage: { from: () => ({ upload, remove }) },
  };
  createClient.mockResolvedValue(client);
  return { insert, update, updateEq, upload, remove };
}

function form(extra: Record<string, string | File> = {}) {
  const fd = new FormData();
  const base: Record<string, string> = {
    title: "Disco Elysium",
    studio: "ZA/UM",
    release_year: "2019",
    platforms: "PC, PS5",
    genres: "RPG",
    rights_confirmed: "on",
  };
  for (const [k, v] of Object.entries({ ...base, ...extra })) fd.set(k, v);
  return fd;
}

beforeEach(() => {
  vi.clearAllMocks();
  getCurrentUser.mockResolvedValue({ id: "u1", email: "a@b.c", role: "user" });
});

describe("proposeGame", () => {
  it("sin sesión no escribe nada", async () => {
    getCurrentUser.mockResolvedValue(null);
    const db = fakeSupabase();

    const r = await proposeGame(form());

    expect(r).toEqual({ ok: false, errors: { form: ["Tenés que iniciar sesión para proponer un juego."] } });
    expect(db.insert).not.toHaveBeenCalled();
  });

  it("sin confirmar los derechos no guarda", async () => {
    const db = fakeSupabase();
    const fd = form();
    fd.delete("rights_confirmed");

    const r = await proposeGame(fd);

    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.errors.rights_confirmed).toBeDefined();
    expect(db.insert).not.toHaveBeenCalled();
  });

  it("inserta como propuesta pendiente del usuario, sin nota ni reseña", async () => {
    const db = fakeSupabase();

    const r = await proposeGame(form());

    expect(r).toEqual({ ok: true, slug: "disco-elysium" });
    expect(db.insert).toHaveBeenCalledWith(
      expect.objectContaining({
        title: "Disco Elysium",
        slug: "disco-elysium",
        platforms: ["PC", "PS5"],
        genres: ["RPG"],
        release_year: 2019,
        from_community: true,
        status: "pending",
        proposed_by: "u1",
        rating: null,
        review_body: null,
        cover_path: null,
      }),
    );
    expect(revalidatePath).toHaveBeenCalledWith("/aportes");
  });

  it("si el juego ya está en el sitio, lo avisa y no inserta", async () => {
    const db = fakeSupabase({ existingSlug: true });

    const r = await proposeGame(form());

    expect(r).toEqual({ ok: false, errors: { title: ["Ese juego ya está en el sitio."] } });
    expect(db.insert).not.toHaveBeenCalled();
  });

  it("si otra propuesta (invisible para él) choca por slug, también lo avisa", async () => {
    fakeSupabase({ insertCode: "23505" });

    const r = await proposeGame(form());

    expect(r).toEqual({ ok: false, errors: { title: ["Ese juego ya está en el sitio."] } });
  });

  it("rechaza portadas inválidas antes de subir", async () => {
    const db = fakeSupabase();

    const r = await proposeGame(form({ cover: new File(["x"], "a.gif", { type: "image/gif" }) }));

    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.errors.cover).toBeDefined();
    expect(db.upload).not.toHaveBeenCalled();
    expect(db.insert).not.toHaveBeenCalled();
  });

  it("sube la portada a la carpeta del usuario y guarda la ruta", async () => {
    const db = fakeSupabase();

    await proposeGame(form({ cover: new File(["x"], "a.png", { type: "image/png" }) }));

    const path = (db.upload.mock.calls[0] as unknown[])[0] as string;
    expect(path).toMatch(/^users\/u1\/[0-9a-f-]{36}\.png$/);
    expect(db.insert).toHaveBeenCalledWith(expect.objectContaining({ cover_path: path }));
  });

  it("borra la portada subida si el insert falla", async () => {
    const db = fakeSupabase({ insertCode: "XX000" });

    const r = await proposeGame(form({ cover: new File(["x"], "a.png", { type: "image/png" }) }));

    expect(r.ok).toBe(false);
    expect(db.remove).toHaveBeenCalledTimes(1);
  });
});

describe("updateProposal", () => {
  const own = { proposed_by: "u1", status: "rejected", cover_path: "users/u1/vieja.png" };

  it("sin sesión no escribe nada", async () => {
    getCurrentUser.mockResolvedValue(null);
    const db = fakeSupabase({ current: own });

    const r = await updateProposal("g1", form());

    expect(r.ok).toBe(false);
    expect(db.update).not.toHaveBeenCalled();
  });

  it("una propuesta rechazada corregida vuelve a pendiente y limpia el rechazo", async () => {
    const db = fakeSupabase({ current: own });

    const r = await updateProposal("g1", form());

    expect(r.ok).toBe(true);
    expect(db.update).toHaveBeenCalledWith(
      expect.objectContaining({
        status: "pending",
        rejection_reason: null,
        reviewed_by: null,
        reviewed_at: null,
      }),
    );
    expect((db.update.mock.calls[0] as unknown[])[0]).not.toHaveProperty("slug");
    expect(revalidatePath).toHaveBeenCalledWith("/aportes");
  });

  it("no toca propuestas ajenas ni inexistentes", async () => {
    const db = fakeSupabase({ current: { ...own, proposed_by: "otro" } });
    expect((await updateProposal("g1", form())).ok).toBe(false);

    const db2 = fakeSupabase({ current: null });
    expect((await updateProposal("g1", form())).ok).toBe(false);

    expect(db.update).not.toHaveBeenCalled();
    expect(db2.update).not.toHaveBeenCalled();
  });

  it("no deja editar un juego ya publicado", async () => {
    const db = fakeSupabase({ current: { ...own, status: "published" } });

    const r = await updateProposal("g1", form());

    expect(r).toEqual({ ok: false, errors: { form: ["Esta propuesta ya no se puede editar."] } });
    expect(db.update).not.toHaveBeenCalled();
  });

  it("al cambiar la portada sube la nueva y borra la vieja", async () => {
    const db = fakeSupabase({ current: own });

    await updateProposal("g1", form({ cover: new File(["x"], "n.webp", { type: "image/webp" }) }));

    const path = (db.upload.mock.calls[0] as unknown[])[0] as string;
    expect(path).toMatch(/^users\/u1\/.+\.webp$/);
    expect(db.update).toHaveBeenCalledWith(expect.objectContaining({ cover_path: path }));
    expect(db.remove).toHaveBeenCalledWith(["users/u1/vieja.png"]);
  });
});
