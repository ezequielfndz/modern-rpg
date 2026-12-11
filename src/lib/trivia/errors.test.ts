import { describe, expect, it } from "vitest";
import { GENERIC_ERROR, triviaErrorCode, triviaErrorMessage } from "./errors";

describe("triviaErrorMessage", () => {
  const casos: Array<[string, string]> = [
    ["TR001", "Tenés que iniciar sesión para jugar."],
    ["TR002", "Ya jugaste las 3 partidas de hoy. Volvé mañana."],
    ["TR003", "Todavía no hay suficientes preguntas para ese modo."],
    ["TR004", "Esa partida no existe."],
    ["TR005", "Esa partida ya terminó."],
    ["TR006", "Esa pregunta todavía no salió o ya se respondió."],
    ["22023", "Elegí una de las cuatro opciones."],
  ];

  it.each(casos)("traduce %s", (code, message) => {
    expect(triviaErrorMessage({ code, message: "boom" })).toBe(message);
  });

  it("un error desconocido no muestra el texto de la base", () => {
    expect(triviaErrorMessage({ code: "XX000", message: "relation does not exist" })).toBe(GENERIC_ERROR);
    expect(triviaErrorMessage(null)).toBe(GENERIC_ERROR);
  });

  it("triviaErrorCode devuelve el código o vacío", () => {
    expect(triviaErrorCode({ code: "TR005" })).toBe("TR005");
    expect(triviaErrorCode(undefined)).toBe("");
  });
});
