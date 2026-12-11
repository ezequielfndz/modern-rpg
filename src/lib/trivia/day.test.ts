import { describe, expect, it } from "vitest";
import { todayStartInstant } from "./day";

describe("todayStartInstant", () => {
  it("antes de las 3 de la mañana UTC todavía es el día anterior en Argentina", () => {
    expect(todayStartInstant(new Date("2026-12-11T01:00:00Z"))).toBe("2026-12-10T00:00:00-03:00");
  });

  it("desde las 3 de la mañana UTC empieza el día argentino", () => {
    expect(todayStartInstant(new Date("2026-12-11T03:00:00Z"))).toBe("2026-12-11T00:00:00-03:00");
  });
});
