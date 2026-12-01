import { describe, expect, it } from "vitest";
import { FAVORITE_CATEGORIES, isCategoryId } from "./categories";

describe("FAVORITE_CATEGORIES", () => {
  it("tiene las cuatro categorías acordadas, en este orden", () => {
    expect(FAVORITE_CATEGORIES.map((c) => c.id)).toEqual([
      "historia",
      "jugabilidad",
      "banda_sonora",
      "mundo",
    ]);
  });

  it("cada categoría tiene un nombre para mostrar", () => {
    for (const category of FAVORITE_CATEGORIES) {
      expect(category.label.length).toBeGreaterThan(3);
    }
  });
});

describe("isCategoryId", () => {
  it("acepta las categorías de la lista", () => {
    expect(isCategoryId("historia")).toBe(true);
    expect(isCategoryId("banda_sonora")).toBe(true);
  });

  it("rechaza lo que no está en la lista", () => {
    expect(isCategoryId("personajes")).toBe(false);
    expect(isCategoryId("el_mas_disfrutado")).toBe(false);
    expect(isCategoryId("")).toBe(false);
    expect(isCategoryId(null)).toBe(false);
    expect(isCategoryId(42)).toBe(false);
  });
});
