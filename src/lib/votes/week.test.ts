import { describe, expect, it } from "vitest";
import { weekStartInstant, weekStartOf } from "./week";

describe("weekStartOf", () => {
  it("devuelve el lunes de la semana (hora de Argentina)", () => {
    expect(weekStartOf(new Date("2026-12-05T15:00:00Z"))).toBe("2026-11-30"); // sábado
    expect(weekStartOf(new Date("2026-11-30T15:00:00Z"))).toBe("2026-11-30"); // lunes
  });

  it("el domingo a las 23:30 de Argentina todavía es la semana vieja", () => {
    expect(weekStartOf(new Date("2026-12-07T02:30:00Z"))).toBe("2026-11-30");
  });

  it("el lunes a las 00:30 de Argentina empieza la semana nueva", () => {
    expect(weekStartOf(new Date("2026-12-07T03:30:00Z"))).toBe("2026-12-07");
  });

  it("cruza bien el cambio de mes y de año", () => {
    expect(weekStartOf(new Date("2027-01-01T15:00:00Z"))).toBe("2026-12-28");
    expect(weekStartOf(new Date("2026-12-02T15:00:00Z"))).toBe("2026-11-30");
  });
});

describe("weekStartInstant", () => {
  it("es el lunes a las 00:00 de Argentina", () => {
    expect(weekStartInstant("2026-11-30")).toBe("2026-11-30T00:00:00-03:00");
    expect(new Date(weekStartInstant("2026-11-30")).toISOString()).toBe("2026-11-30T03:00:00.000Z");
  });
});
