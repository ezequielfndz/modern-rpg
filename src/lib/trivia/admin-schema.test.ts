import { describe, expect, it } from "vitest";
import { parseQuestion, questionFieldErrors, questionInputSchema } from "./admin-schema";

const GAME = "c0000000-0000-0000-0000-000000000001";

function form(values: Record<string, string>, published = true) {
  const data = new FormData();
  const base: Record<string, string> = {
    body: "¿Qué estudio desarrolló Baldur's Gate 3?",
    option_0: "Larian Studios",
    option_1: "BioWare",
    option_2: "Obsidian",
    option_3: "Bethesda",
    correct_index: "0",
    explanation: "",
    game_id: "",
    ...values,
  };
  for (const [key, value] of Object.entries(base)) data.set(key, value);
  if (published) data.set("published", "on");
  return data;
}

describe("parseQuestion", () => {
  it("acepta una pregunta válida y la deja lista para guardar", () => {
    const result = parseQuestion(form({ explanation: "  Hicieron Divinity.  ", game_id: GAME }));

    expect(result.success).toBe(true);
    if (!result.success) return;
    expect(result.data).toEqual({
      body: "¿Qué estudio desarrolló Baldur's Gate 3?",
      options: ["Larian Studios", "BioWare", "Obsidian", "Bethesda"],
      correct_index: 0,
      explanation: "Hicieron Divinity.",
      game_id: GAME,
      published: true,
    });
  });

  it("la explicación vacía queda en null y «General» (sin juego) también", () => {
    const result = parseQuestion(form({}));

    expect(result.success && result.data.explanation).toBeNull();
    expect(result.success && result.data.game_id).toBeNull();
  });

  it("sin tildar «Publicada» queda como borrador", () => {
    const result = parseQuestion(form({}, false));

    expect(result.success && result.data.published).toBe(false);
  });

  it("recorta los espacios de la pregunta y de las opciones", () => {
    const result = parseQuestion(form({ body: "  ¿Quién es Geralt?  ", option_1: "  Yennefer " }));

    expect(result.success && result.data.body).toBe("¿Quién es Geralt?");
    expect(result.success && result.data.options[1]).toBe("Yennefer");
  });

  it("la respuesta correcta puede ser cualquiera de las cuatro", () => {
    for (const index of ["0", "1", "2", "3"]) {
      const result = parseQuestion(form({ correct_index: index }));
      expect(result.success && result.data.correct_index).toBe(Number(index));
    }
  });

  it("rechaza una respuesta correcta que falta o fuera de rango", () => {
    for (const value of ["", "4", "-1", "a", "1.5"]) {
      expect(parseQuestion(form({ correct_index: value })).success).toBe(false);
    }
  });

  it("rechaza una pregunta muy corta o muy larga", () => {
    expect(parseQuestion(form({ body: "¿Eh?" })).success).toBe(false);
    expect(parseQuestion(form({ body: "x".repeat(301) })).success).toBe(false);
    expect(parseQuestion(form({ body: "x".repeat(300) })).success).toBe(true);
  });

  it("rechaza opciones vacías o de más de 120 caracteres", () => {
    expect(parseQuestion(form({ option_2: "   " })).success).toBe(false);
    expect(parseQuestion(form({ option_3: "x".repeat(121) })).success).toBe(false);
    expect(parseQuestion(form({ option_3: "x".repeat(120) })).success).toBe(true);
  });

  it("rechaza opciones repetidas, también con otras mayúsculas", () => {
    expect(parseQuestion(form({ option_1: "Larian Studios" })).success).toBe(false);
    expect(parseQuestion(form({ option_1: "LARIAN studios" })).success).toBe(false);
  });

  it("rechaza una explicación de más de 400 caracteres", () => {
    expect(parseQuestion(form({ explanation: "x".repeat(401) })).success).toBe(false);
    expect(parseQuestion(form({ explanation: "x".repeat(400) })).success).toBe(true);
  });

  it("rechaza un juego que no es un identificador", () => {
    expect(parseQuestion(form({ game_id: "xxx" })).success).toBe(false);
  });
});

describe("questionFieldErrors", () => {
  it("nombra cada opción por su lugar (option_0 a option_3)", () => {
    const result = parseQuestion(form({ option_2: "" }));
    expect(result.success).toBe(false);
    if (result.success) return;

    expect(Object.keys(questionFieldErrors(result.error))).toEqual(["option_2"]);
  });

  it("las opciones repetidas se informan en «options»", () => {
    const result = parseQuestion(form({ option_1: "Larian Studios" }));
    if (result.success) throw new Error("debía fallar");

    expect(questionFieldErrors(result.error)).toHaveProperty("options");
  });

  it("junta los errores de varios campos", () => {
    const result = parseQuestion(form({ body: "", correct_index: "" }));
    if (result.success) throw new Error("debía fallar");

    expect(Object.keys(questionFieldErrors(result.error)).sort()).toEqual(["body", "correct_index"]);
  });
});

describe("questionInputSchema", () => {
  it("pide exactamente cuatro opciones", () => {
    expect(
      questionInputSchema.safeParse({
        body: "¿Una pregunta?",
        options: ["a", "b", "c"],
        correct_index: "0",
        explanation: "",
        game_id: "",
        published: true,
      }).success,
    ).toBe(false);
  });
});
