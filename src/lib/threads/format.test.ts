import { describe, expect, it } from "vitest";
import { formatThreadDate, replyCountLabel } from "./format";

describe("formatThreadDate", () => {
  it("muestra el día en Argentina, no el de UTC", () => {
    // 02:00 UTC del 6 de diciembre todavía es el 5 en Buenos Aires.
    expect(formatThreadDate("2026-12-06T02:00:00Z")).toBe("5 de diciembre de 2026");
    expect(formatThreadDate("2026-12-06T12:00:00Z")).toBe("6 de diciembre de 2026");
  });
});

describe("replyCountLabel", () => {
  it("usa singular y plural", () => {
    expect(replyCountLabel(0)).toBe("Sin respuestas");
    expect(replyCountLabel(1)).toBe("1 respuesta");
    expect(replyCountLabel(2)).toBe("2 respuestas");
    expect(replyCountLabel(120)).toBe("120 respuestas");
  });
});
