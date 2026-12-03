import { describe, expect, it } from "vitest";
import { communityGameInputSchema } from "./community-schema";

const base = {
  title: "Disco Elysium",
  studio: "ZA/UM",
  release_year: "2019",
  platforms: ["PC"],
  genres: ["RPG"],
  rating: "",
  review_body: "",
};

describe("communityGameInputSchema", () => {
  it("sin puntaje ni reseña es válido y deja ambos en null", () => {
    const r = communityGameInputSchema.safeParse(base);

    expect(r.success).toBe(true);
    if (r.success) {
      expect(r.data.rating).toBeNull();
      expect(r.data.review_body).toBeNull();
    }
  });

  it("una reseña de solo espacios queda en null", () => {
    const r = communityGameInputSchema.safeParse({ ...base, review_body: "   \n " });

    expect(r.success && r.data.review_body).toBeNull();
  });

  it("si hay puntaje y reseña los conserva", () => {
    const r = communityGameInputSchema.safeParse({ ...base, rating: "8", review_body: "Muy buen juego." });

    expect(r.success).toBe(true);
    if (r.success) {
      expect(r.data.rating).toBe(8);
      expect(r.data.review_body).toBe("Muy buen juego.");
    }
  });

  it("si hay puntaje, debe ser un entero de 1 a 10", () => {
    for (const rating of ["0", "11", "7.5", "abc"]) {
      expect(communityGameInputSchema.safeParse({ ...base, rating }).success).toBe(false);
    }
  });

  it("conserva los límites de la ficha", () => {
    expect(communityGameInputSchema.safeParse({ ...base, title: "" }).success).toBe(false);
    expect(communityGameInputSchema.safeParse({ ...base, release_year: "1979" }).success).toBe(false);
    expect(communityGameInputSchema.safeParse({ ...base, platforms: [] }).success).toBe(false);
    expect(communityGameInputSchema.safeParse({ ...base, review_body: "a".repeat(20001) }).success).toBe(false);
  });
});
