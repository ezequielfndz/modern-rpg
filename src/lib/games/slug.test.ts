import { describe, expect, it } from "vitest";
import { slugify, uniqueSlug } from "./slug";

describe("slugify", () => {
  it("pasa a minúsculas y une con guiones", () => {
    expect(slugify("The Witcher 3: Wild Hunt")).toBe("the-witcher-3-wild-hunt");
  });
  it("quita acentos y convierte la ñ", () => {
    expect(slugify("Pokémon Ñandú")).toBe("pokemon-nandu");
  });
  it("colapsa símbolos y espacios repetidos y recorta guiones", () => {
    expect(slugify("  --Baldur's   Gate!!  3-- ")).toBe("baldur-s-gate-3");
  });
  it("devuelve vacío si no queda nada utilizable", () => {
    expect(slugify("¡¡¡???")).toBe("");
  });
});

describe("uniqueSlug", () => {
  it("usa el slug base si está libre", () => {
    expect(uniqueSlug("Elden Ring", [])).toBe("elden-ring");
  });
  it("agrega -2 y luego -3 ante colisiones", () => {
    expect(uniqueSlug("Elden Ring", ["elden-ring"])).toBe("elden-ring-2");
    expect(uniqueSlug("Elden Ring", ["elden-ring", "elden-ring-2"])).toBe("elden-ring-3");
  });
  it("usa 'juego' si el título no produce slug", () => {
    expect(uniqueSlug("???", [])).toBe("juego");
    expect(uniqueSlug("???", ["juego"])).toBe("juego-2");
  });
});
