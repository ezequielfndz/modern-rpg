import { describe, expect, it } from "vitest";
import { idSchema, replyInputSchema, threadInputSchema } from "./schema";

const GAME = "c0000000-0000-0000-0000-000000000001";
const THREAD = "e0000000-0000-0000-0000-000000000001";

describe("threadInputSchema", () => {
  it("acepta una discusión con categoría, y con juego o sin él", () => {
    const base = { kind: "discusion", category: "guia", title: "Guía de inicio", body: "Un texto de más de diez caracteres." };

    expect(threadInputSchema.safeParse(base).success).toBe(true);
    expect(threadInputSchema.safeParse({ ...base, game_id: GAME, spoiler: true }).success).toBe(true);
  });

  it("una discusión necesita categoría conocida", () => {
    const base = { kind: "discusion", title: "Un título", body: "Un texto de más de diez caracteres." };

    expect(threadInputSchema.safeParse(base).success).toBe(false);
    expect(threadInputSchema.safeParse({ ...base, category: "otra" }).success).toBe(false);
  });

  it("una sugerencia no lleva categoría ni juego", () => {
    const base = { kind: "sugerencia", title: "Una idea", body: "Un texto de más de diez caracteres." };

    expect(threadInputSchema.safeParse(base).success).toBe(true);
    const parsed = threadInputSchema.safeParse({ ...base, category: "general", game_id: GAME });
    expect(parsed.success).toBe(true);
    expect(parsed.success && "category" in parsed.data).toBe(false);
    expect(parsed.success && "game_id" in parsed.data).toBe(false);
  });

  it("recorta los espacios y controla los largos de título y texto", () => {
    const ok = threadInputSchema.safeParse({ kind: "sugerencia", title: "  Una idea  ", body: "  Un texto de más de diez caracteres.  " });
    expect(ok.success && ok.data.title).toBe("Una idea");

    const bad = (over: object) => threadInputSchema.safeParse({ kind: "sugerencia", title: "Una idea", body: "Un texto de más de diez caracteres.", ...over }).success;
    expect(bad({ title: "ab" })).toBe(false);
    expect(bad({ title: "   " })).toBe(false);
    expect(bad({ title: "x".repeat(121) })).toBe(false);
    expect(bad({ title: "x".repeat(120) })).toBe(true);
    expect(bad({ body: "corto" })).toBe(false);
    expect(bad({ body: "x".repeat(5001) })).toBe(false);
    expect(bad({ body: "x".repeat(5000) })).toBe(true);
  });

  it("el spoiler es falso por defecto y el juego tiene que ser un identificador válido", () => {
    const parsed = threadInputSchema.safeParse({ kind: "discusion", category: "general", title: "Un título", body: "Un texto de más de diez caracteres." });
    expect(parsed.success && parsed.data.spoiler).toBe(false);

    expect(threadInputSchema.safeParse({ kind: "discusion", category: "general", title: "Un título", body: "Un texto de más de diez caracteres.", game_id: "xxx" }).success).toBe(false);
  });

  it("rechaza un tipo desconocido", () => {
    expect(threadInputSchema.safeParse({ kind: "anuncio", title: "Un título", body: "Un texto de más de diez caracteres." }).success).toBe(false);
  });
});

describe("replyInputSchema", () => {
  it("acepta una respuesta de 1 a 3000 caracteres y recorta los espacios", () => {
    const ok = replyInputSchema.safeParse({ thread_id: THREAD, body: "  Hola  " });
    expect(ok.success && ok.data.body).toBe("Hola");
    expect(ok.success && ok.data.spoiler).toBe(false);

    expect(replyInputSchema.safeParse({ thread_id: THREAD, body: "x".repeat(3000) }).success).toBe(true);
    expect(replyInputSchema.safeParse({ thread_id: THREAD, body: "x".repeat(3001) }).success).toBe(false);
    expect(replyInputSchema.safeParse({ thread_id: THREAD, body: "   " }).success).toBe(false);
  });

  it("el hilo tiene que ser un identificador válido", () => {
    expect(replyInputSchema.safeParse({ thread_id: "xxx", body: "Hola" }).success).toBe(false);
  });
});

describe("idSchema", () => {
  it("solo acepta identificadores", () => {
    expect(idSchema.safeParse(THREAD).success).toBe(true);
    expect(idSchema.safeParse("1; drop table threads").success).toBe(false);
  });
});
