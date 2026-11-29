import { describe, expect, it } from "vitest";
import { gameInputSchema } from "./schema";

const valid = {
  title: "Elden Ring",
  studio: "FromSoftware",
  release_year: 2022,
  platforms: ["PC", "PS5"],
  genres: ["Action RPG"],
  review_body: "Un mundo enorme.",
  rating: 9,
};

describe("gameInputSchema", () => {
  it("acepta un juego válido", () => {
    expect(gameInputSchema.safeParse(valid).success).toBe(true);
  });
  it("convierte strings numéricos de formulario (año y puntaje)", () => {
    const r = gameInputSchema.safeParse({ ...valid, release_year: "2022", rating: "9" });
    expect(r.success).toBe(true);
    if (r.success) {
      expect(r.data.release_year).toBe(2022);
      expect(r.data.rating).toBe(9);
    }
  });
  it.each([0, 11, 7.5])("rechaza puntaje %s", (rating) => {
    expect(gameInputSchema.safeParse({ ...valid, rating }).success).toBe(false);
  });
  it.each([1979, 2101])("rechaza año %s", (release_year) => {
    expect(gameInputSchema.safeParse({ ...valid, release_year }).success).toBe(false);
  });
  it("rechaza plataformas o géneros vacíos", () => {
    expect(gameInputSchema.safeParse({ ...valid, platforms: [] }).success).toBe(false);
    expect(gameInputSchema.safeParse({ ...valid, genres: [] }).success).toBe(false);
  });
  it("valida el largo del título (1 a 120)", () => {
    expect(gameInputSchema.safeParse({ ...valid, title: "" }).success).toBe(false);
    expect(gameInputSchema.safeParse({ ...valid, title: "a".repeat(120) }).success).toBe(true);
    expect(gameInputSchema.safeParse({ ...valid, title: "a".repeat(121) }).success).toBe(false);
  });
  it("limita la reseña a 20000 caracteres", () => {
    expect(gameInputSchema.safeParse({ ...valid, review_body: "a".repeat(20000) }).success).toBe(true);
    expect(gameInputSchema.safeParse({ ...valid, review_body: "a".repeat(20001) }).success).toBe(false);
  });
  it("recorta espacios del título", () => {
    const r = gameInputSchema.safeParse({ ...valid, title: "  Elden Ring  " });
    expect(r.success && r.data.title).toBe("Elden Ring");
  });
});
