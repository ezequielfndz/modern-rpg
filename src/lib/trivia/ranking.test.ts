import { describe, expect, it } from "vitest";
import { modeOptions, rankingName, runsLeftText } from "./ranking";
import type { Availability } from "./types";

describe("rankingName", () => {
  it("usa el nombre elegido, si no el @usuario, si no «Jugador»", () => {
    expect(rankingName({ displayName: "Ana Gómez", username: "ana_gomez" })).toBe("Ana Gómez");
    expect(rankingName({ displayName: null, username: "ana_gomez" })).toBe("@ana_gomez");
    expect(rankingName({ displayName: null, username: null })).toBe("Jugador");
  });
});

describe("modeOptions", () => {
  const availability: Availability = {
    mix: true,
    mixQuestions: 35,
    games: [
      { id: "c1", slug: "juego-1", title: "Uno", questions: 10 },
      { id: "c2", slug: "juego-2", title: "Dos", questions: 12 },
    ],
  };

  it("la mezcla va primero y con valor vacío; cada juego con su identificador", () => {
    expect(modeOptions(availability)).toEqual([
      { value: "", label: "Mezcla de todos los juegos (35 preguntas)" },
      { value: "c1", label: "Uno (10 preguntas)" },
      { value: "c2", label: "Dos (12 preguntas)" },
    ]);
  });

  it("sin mezcla disponible no la ofrece", () => {
    expect(modeOptions({ ...availability, mix: false, mixQuestions: 0, games: [] })).toEqual([]);
  });
});

describe("runsLeftText", () => {
  it("concuerda en singular y plural", () => {
    expect(runsLeftText(3)).toBe("Te quedan 3 de 3 partidas hoy.");
    expect(runsLeftText(1)).toBe("Te queda 1 de 3 partidas hoy.");
  });
});
