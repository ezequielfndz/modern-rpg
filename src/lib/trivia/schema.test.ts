import { describe, expect, it } from "vitest";
import { answerInputSchema, runIdSchema, startInputSchema } from "./schema";

const ID = "d0000000-0000-0000-0000-000000000001";

describe("startInputSchema", () => {
  it("acepta la mezcla (sin juego) y un juego válido", () => {
    expect(startInputSchema.safeParse({ game_id: null }).success).toBe(true);
    expect(startInputSchema.safeParse({ game_id: ID }).success).toBe(true);
  });

  it("rechaza un juego que no es un identificador", () => {
    expect(startInputSchema.safeParse({ game_id: "xxx" }).success).toBe(false);
  });
});

describe("answerInputSchema", () => {
  it("acepta las opciones 0 a 3", () => {
    for (const chosen of [0, 1, 2, 3]) expect(answerInputSchema.safeParse({ run_id: ID, chosen }).success).toBe(true);
  });

  it("rechaza opciones fuera de rango, decimales y partidas inválidas", () => {
    expect(answerInputSchema.safeParse({ run_id: ID, chosen: 4 }).success).toBe(false);
    expect(answerInputSchema.safeParse({ run_id: ID, chosen: -1 }).success).toBe(false);
    expect(answerInputSchema.safeParse({ run_id: ID, chosen: 1.5 }).success).toBe(false);
    expect(answerInputSchema.safeParse({ run_id: "xxx", chosen: 1 }).success).toBe(false);
  });
});

describe("runIdSchema", () => {
  it("solo acepta identificadores", () => {
    expect(runIdSchema.safeParse(ID).success).toBe(true);
    expect(runIdSchema.safeParse("hola").success).toBe(false);
  });
});
