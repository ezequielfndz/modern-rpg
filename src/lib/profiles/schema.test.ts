import { describe, expect, it } from "vitest";
import { isValidUsername, profileInputSchema } from "./schema";

const valid = {
  display_name: "Ezequiel F.",
  username: "ezequiel_dev",
  bio: "Fan de los JRPG.",
  favorite_characters: ["Aerith"],
};

function parse(over: Record<string, unknown> = {}) {
  return profileInputSchema.safeParse({ ...valid, ...over });
}

function failedFields(over: Record<string, unknown>): string[] {
  const result = parse(over);
  if (result.success) return [];
  return [...new Set(result.error.issues.map((i) => String(i.path[0])))];
}

describe("isValidUsername", () => {
  it("acepta minúsculas, números y guion bajo de 3 a 20 caracteres", () => {
    expect(isValidUsername("abc")).toBe(true);
    expect(isValidUsername("ezequiel_dev_99")).toBe(true);
    expect(isValidUsername("a".repeat(20))).toBe(true);
  });

  it("rechaza lo demás", () => {
    expect(isValidUsername("ab")).toBe(false);
    expect(isValidUsername("a".repeat(21))).toBe(false);
    expect(isValidUsername("Ezequiel")).toBe(false);
    expect(isValidUsername("mi usuario")).toBe(false);
    expect(isValidUsername("a-b")).toBe(false);
    expect(isValidUsername("ñandú")).toBe(false);
    expect(isValidUsername("")).toBe(false);
  });
});

describe("profileInputSchema", () => {
  it("acepta un perfil válido", () => {
    const result = parse();
    expect(result.success).toBe(true);
    if (result.success) expect(result.data).toEqual(valid);
  });

  it("recorta espacios y pasa el usuario a minúsculas", () => {
    const result = parse({ display_name: "  Ezequiel F.  ", username: "  Ezequiel_Dev " });
    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.display_name).toBe("Ezequiel F.");
      expect(result.data.username).toBe("ezequiel_dev");
    }
  });

  it("rechaza usuarios de formato inválido", () => {
    expect(failedFields({ username: "ab" })).toEqual(["username"]);
    expect(failedFields({ username: "a".repeat(21) })).toEqual(["username"]);
    expect(failedFields({ username: "mi usuario" })).toEqual(["username"]);
    expect(failedFields({ username: "a-b" })).toEqual(["username"]);
    expect(failedFields({ username: "" })).toEqual(["username"]);
  });

  it("rechaza usuarios reservados, también con mayúsculas", () => {
    expect(failedFields({ username: "admin" })).toEqual(["username"]);
    expect(failedFields({ username: "Moderador" })).toEqual(["username"]);
    expect(failedFields({ username: "modern_rpg" })).toEqual(["username"]);
  });

  it("el nombre debe tener de 2 a 40 caracteres", () => {
    expect(failedFields({ display_name: "x" })).toEqual(["display_name"]);
    expect(failedFields({ display_name: "   " })).toEqual(["display_name"]);
    expect(failedFields({ display_name: "x".repeat(41) })).toEqual(["display_name"]);
    expect(parse({ display_name: "x".repeat(40) }).success).toBe(true);
  });

  it("la descripción admite hasta 280 caracteres y vacía queda en null", () => {
    expect(parse({ bio: "a".repeat(280) }).success).toBe(true);
    expect(failedFields({ bio: "a".repeat(281) })).toEqual(["bio"]);
    const result = parse({ bio: "   " });
    expect(result.success).toBe(true);
    if (result.success) expect(result.data.bio).toBeNull();
  });

  it("los personajes: ignora vacíos y repetidos (sin distinguir mayúsculas) y recorta", () => {
    const result = parse({ favorite_characters: ["  Aerith ", "", "   ", "aerith", "Geralt"] });
    expect(result.success).toBe(true);
    if (result.success) expect(result.data.favorite_characters).toEqual(["Aerith", "Geralt"]);
  });

  it("los personajes: máximo 3 y de hasta 40 caracteres", () => {
    expect(parse({ favorite_characters: ["A1", "B2", "C3"] }).success).toBe(true);
    expect(failedFields({ favorite_characters: ["A1", "B2", "C3", "D4"] })).toEqual([
      "favorite_characters",
    ]);
    expect(failedFields({ favorite_characters: ["x".repeat(41)] })).toEqual([
      "favorite_characters",
    ]);
    expect(parse({ favorite_characters: [] }).success).toBe(true);
  });
});
