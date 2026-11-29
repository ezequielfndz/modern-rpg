import { describe, expect, it } from "vitest";
import { averageRating } from "./rating";

describe("averageRating", () => {
  it("devuelve null sin puntuaciones (la UI muestra 'Sin puntuaciones')", () => {
    expect(averageRating([])).toBeNull();
  });
  it("promedia y redondea a un decimal", () => {
    expect(averageRating([8, 9, 9])).toBe(8.7);
    expect(averageRating([10])).toBe(10);
    expect(averageRating([7, 8])).toBe(7.5);
  });
});
