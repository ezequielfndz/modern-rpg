import { describe, expect, it } from "vitest";
import { reviewInputSchema } from "./schema";

const body20 = "a".repeat(20);

describe("reviewInputSchema", () => {
  it("acepta una reseña con texto y puntuación", () => {
    const r = reviewInputSchema.safeParse({ rating: "8", body: body20 });
    expect(r.success).toBe(true);
    if (r.success) expect(r.data.rating).toBe(8);
  });
  it("la puntuación es opcional: vacío o null dan null", () => {
    for (const rating of ["", null]) {
      const r = reviewInputSchema.safeParse({ rating, body: body20 });
      expect(r.success).toBe(true);
      if (r.success) expect(r.data.rating).toBeNull();
    }
  });
  it.each([0, 11, 7.5, "abc"])("rechaza la puntuación %s", (rating) => {
    expect(reviewInputSchema.safeParse({ rating, body: body20 }).success).toBe(false);
  });
  it("rechaza texto de 19 y de 2001 caracteres, acepta 20 y 2000", () => {
    expect(reviewInputSchema.safeParse({ rating: 5, body: "a".repeat(19) }).success).toBe(false);
    expect(reviewInputSchema.safeParse({ rating: 5, body: "a".repeat(2001) }).success).toBe(false);
    expect(reviewInputSchema.safeParse({ rating: 5, body: "a".repeat(20) }).success).toBe(true);
    expect(reviewInputSchema.safeParse({ rating: 5, body: "a".repeat(2000) }).success).toBe(true);
  });
  it("recorta espacios antes de contar: 19 letras con espacios no alcanzan", () => {
    expect(reviewInputSchema.safeParse({ rating: 5, body: `   ${"a".repeat(19)}   ` }).success).toBe(false);
  });
});
