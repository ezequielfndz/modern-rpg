import { describe, expect, it, vi } from "vitest";
import { MAX_COVER_BYTES, coverProblem, readCover, uploadCover } from "./cover-upload";

function formWith(file?: File) {
  const fd = new FormData();
  if (file) fd.set("cover", file);
  return fd;
}

describe("readCover", () => {
  it("devuelve null si no se eligió portada", () => {
    expect(readCover(formWith())).toBeNull();
    expect(readCover(formWith(new File([], "vacio.png", { type: "image/png" })))).toBeNull();
  });

  it("acepta JPG, PNG y WebP", () => {
    for (const type of ["image/jpeg", "image/png", "image/webp"]) {
      const file = new File(["x"], "portada", { type });
      expect(readCover(formWith(file))).toBe(file);
    }
  });

  it("rechaza otros tipos de archivo", () => {
    const result = readCover(formWith(new File(["x"], "a.gif", { type: "image/gif" })));
    expect(result).toEqual({ error: "La portada debe ser JPG, PNG o WebP." });
  });

  it("rechaza portadas de más de 4 MB", () => {
    const big = new File([new Uint8Array(MAX_COVER_BYTES + 1)], "grande.png", { type: "image/png" });
    expect(readCover(formWith(big))).toEqual({ error: "La portada no puede pesar más de 4 MB." });
  });

  it("acepta una portada de exactamente 4 MB", () => {
    const exact = new File([new Uint8Array(MAX_COVER_BYTES)], "justa.png", { type: "image/png" });
    expect(readCover(formWith(exact))).toBe(exact);
  });
});

function fakeStorage(error: boolean = false) {
  const upload = vi.fn(async () => ({ error: error ? { message: "boom" } : null }));
  const client = { storage: { from: () => ({ upload }) } };
  return { client, upload };
}

describe("uploadCover", () => {
  const file = new File(["x"], "a.png", { type: "image/png" });

  it("sin carpeta guarda en la raíz con un nombre al azar y la extensión del tipo", async () => {
    const { client, upload } = fakeStorage();

    const result = await uploadCover(client, file);

    expect(result).toEqual({ path: expect.stringMatching(/^[0-9a-f-]{36}\.png$/) });
    expect(upload).toHaveBeenCalledTimes(1);
  });

  it("con carpeta guarda dentro de ella", async () => {
    const { client } = fakeStorage();

    const result = await uploadCover(client, file, "users/u1");

    expect(result).toEqual({ path: expect.stringMatching(/^users\/u1\/[0-9a-f-]{36}\.png$/) });
  });

  it("devuelve un error si la subida falla", async () => {
    const { client } = fakeStorage(true);

    expect(await uploadCover(client, file)).toEqual({ error: "No se pudo subir la portada." });
  });
});

describe("coverProblem", () => {
  it("el límite es de 4 MB, por debajo del tope de 4,5 MB de Vercel", () => {
    expect(MAX_COVER_BYTES).toBe(4 * 1024 * 1024);
  });

  it("acepta una imagen válida y no pasada de peso", () => {
    expect(coverProblem({ size: 1000, type: "image/png" })).toBeNull();
    expect(coverProblem({ size: MAX_COVER_BYTES, type: "image/webp" })).toBeNull();
  });

  it("explica por qué rechaza el tipo o el peso", () => {
    expect(coverProblem({ size: 1000, type: "image/gif" })).toBe("La portada debe ser JPG, PNG o WebP.");
    expect(coverProblem({ size: MAX_COVER_BYTES + 1, type: "image/jpeg" })).toBe(
      "La portada no puede pesar más de 4 MB.",
    );
  });
});
