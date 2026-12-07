import { describe, expect, it } from "vitest";
import { listHref, parseListParams } from "./url";

describe("listHref", () => {
  it("sin filtros apunta a la lista pelada", () => {
    expect(listHref("/discusiones", {})).toBe("/discusiones");
    expect(listHref("/discusiones", { page: 1 })).toBe("/discusiones");
  });

  it("suma solo los filtros que hay", () => {
    expect(listHref("/discusiones", { category: "guia" })).toBe("/discusiones?categoria=guia");
    expect(listHref("/discusiones", { gameSlug: "elden-ring", page: 3 })).toBe("/discusiones?juego=elden-ring&pagina=3");
    expect(listHref("/sugerencias", { status: "hecha" })).toBe("/sugerencias?estado=hecha");
  });
});

describe("parseListParams", () => {
  it("lee categoría, estado, juego y página válidos", () => {
    expect(parseListParams({ categoria: "pregunta", juego: "elden-ring", pagina: "2", estado: "en_estudio" })).toEqual({
      category: "pregunta",
      gameSlug: "elden-ring",
      page: 2,
      status: "en_estudio",
    });
  });

  it("descarta lo desconocido o mal formado", () => {
    expect(parseListParams({ categoria: "otra", estado: "xx", juego: "no es un slug!", pagina: "-4" })).toEqual({ page: 1 });
    expect(parseListParams({ pagina: "abc" })).toEqual({ page: 1 });
    expect(parseListParams({})).toEqual({ page: 1 });
  });

  it("si un parámetro viene repetido toma el primero", () => {
    expect(parseListParams({ categoria: ["guia", "general"] })).toEqual({ category: "guia", page: 1 });
  });
});
