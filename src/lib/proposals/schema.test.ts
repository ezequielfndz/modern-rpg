import { describe, expect, it } from "vitest";
import { proposalInputSchema } from "./schema";

const valid = {
  title: "Disco Elysium",
  studio: "ZA/UM",
  release_year: "2019",
  platforms: ["PC"],
  genres: ["RPG"],
  rights_confirmed: true,
};

describe("proposalInputSchema", () => {
  it("acepta una propuesta válida", () => {
    const r = proposalInputSchema.safeParse(valid);
    expect(r.success).toBe(true);
    if (r.success) expect(r.data.release_year).toBe(2019);
  });

  it("exige confirmar los derechos de la portada", () => {
    expect(proposalInputSchema.safeParse({ ...valid, rights_confirmed: false }).success).toBe(false);
    const sin: Record<string, unknown> = { ...valid };
    delete sin.rights_confirmed;
    expect(proposalInputSchema.safeParse(sin).success).toBe(false);
  });

  it("usa los mismos límites que el formulario del admin", () => {
    expect(proposalInputSchema.safeParse({ ...valid, title: "" }).success).toBe(false);
    expect(proposalInputSchema.safeParse({ ...valid, title: "a".repeat(121) }).success).toBe(false);
    expect(proposalInputSchema.safeParse({ ...valid, studio: "" }).success).toBe(false);
    expect(proposalInputSchema.safeParse({ ...valid, release_year: "1979" }).success).toBe(false);
    expect(proposalInputSchema.safeParse({ ...valid, platforms: [] }).success).toBe(false);
    expect(proposalInputSchema.safeParse({ ...valid, genres: [] }).success).toBe(false);
  });

  it("no deja pasar reseña ni nota: eso es del editor", () => {
    const r = proposalInputSchema.safeParse({ ...valid, rating: 9, review_body: "hola" });
    expect(r.success).toBe(true);
    if (r.success) {
      expect(r.data).not.toHaveProperty("rating");
      expect(r.data).not.toHaveProperty("review_body");
    }
  });
});
