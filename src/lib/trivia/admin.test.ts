import { describe, expect, it } from "vitest";
import { filterQuestions, parseFilter, summarize, truncate, type AdminQuestionRow } from "./admin";

const GAME = "c0000000-0000-0000-0000-000000000001";
const row = (extra: Partial<AdminQuestionRow> = {}): AdminQuestionRow => ({
  id: "q",
  body: "¿Pregunta?",
  published: true,
  game_id: null,
  game_title: null,
  ...extra,
});

describe("parseFilter", () => {
  it("entiende «general», un juego válido y todo lo demás como «todas»", () => {
    expect(parseFilter("general")).toEqual({ kind: "general" });
    expect(parseFilter(GAME)).toEqual({ kind: "game", id: GAME });
    expect(parseFilter(undefined)).toEqual({ kind: "all" });
    expect(parseFilter("")).toEqual({ kind: "all" });
    expect(parseFilter("cualquier cosa")).toEqual({ kind: "all" });
  });

  it("si el parámetro viene repetido usa el primero", () => {
    expect(parseFilter(["general", GAME])).toEqual({ kind: "general" });
  });
});

describe("filterQuestions", () => {
  const rows = [row({ id: "a" }), row({ id: "b", game_id: GAME, game_title: "Uno" }), row({ id: "c", game_id: "otro" })];

  it("sin filtro devuelve todas", () => {
    expect(filterQuestions(rows, { kind: "all" })).toHaveLength(3);
  });

  it("las generales son las que no tienen juego", () => {
    expect(filterQuestions(rows, { kind: "general" }).map((r) => r.id)).toEqual(["a"]);
  });

  it("por juego devuelve solo las de ese juego", () => {
    expect(filterQuestions(rows, { kind: "game", id: GAME }).map((r) => r.id)).toEqual(["b"]);
  });
});

describe("summarize", () => {
  it("cuenta publicadas y borradores", () => {
    const rows = [row(), row(), row({ published: false })];

    expect(summarize(rows)).toEqual({ total: 3, published: 2, drafts: 1, missingForMix: 8 });
  });

  it("con 10 publicadas o más no falta ninguna", () => {
    expect(summarize(Array.from({ length: 10 }, () => row())).missingForMix).toBe(0);
    expect(summarize(Array.from({ length: 14 }, () => row())).missingForMix).toBe(0);
  });

  it("sin preguntas faltan las 10", () => {
    expect(summarize([])).toEqual({ total: 0, published: 0, drafts: 0, missingForMix: 10 });
  });
});

describe("truncate", () => {
  it("deja intacto lo corto y junta los espacios", () => {
    expect(truncate("  ¿Hola   mundo?  ", 50)).toBe("¿Hola mundo?");
  });

  it("corta lo largo con puntos suspensivos sin pasarse del largo", () => {
    const result = truncate("a".repeat(100), 20);

    expect(result).toHaveLength(20);
    expect(result.endsWith("…")).toBe(true);
  });
});
