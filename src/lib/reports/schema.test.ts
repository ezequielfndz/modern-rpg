import { describe, expect, it } from "vitest";
import { REPORT_REASONS } from "./reasons";
import { reportInputSchema } from "./schema";

const valid = {
  target_type: "game",
  target_id: "c0000000-0000-0000-0000-000000000001",
  reason: "spam",
  details: "",
};

describe("reportInputSchema", () => {
  it("acepta un reporte válido y deja el detalle vacío en null", () => {
    const r = reportInputSchema.safeParse(valid);

    expect(r.success).toBe(true);
    if (r.success) expect(r.data.details).toBeNull();
  });

  it("acepta los cuatro tipos de contenido", () => {
    for (const target_type of ["game", "review", "thread", "reply"]) {
      expect(reportInputSchema.safeParse({ ...valid, target_type }).success).toBe(true);
    }
  });

  it("acepta cada motivo de la lista y rechaza los demás", () => {
    for (const { id } of REPORT_REASONS) {
      expect(reportInputSchema.safeParse({ ...valid, reason: id }).success).toBe(true);
    }
    expect(REPORT_REASONS.map((r) => r.id)).toEqual(["ilegal", "sexual", "spam", "derechos", "otro"]);
    expect(reportInputSchema.safeParse({ ...valid, reason: "aburrido" }).success).toBe(false);
  });

  it("rechaza tipos de contenido y ids inválidos", () => {
    expect(reportInputSchema.safeParse({ ...valid, target_type: "usuario" }).success).toBe(false);
    expect(reportInputSchema.safeParse({ ...valid, target_id: "no-es-un-id" }).success).toBe(false);
  });

  it("el detalle admite hasta 500 caracteres y se recorta", () => {
    expect(reportInputSchema.safeParse({ ...valid, details: "a".repeat(500) }).success).toBe(true);
    expect(reportInputSchema.safeParse({ ...valid, details: "a".repeat(501) }).success).toBe(false);

    const r = reportInputSchema.safeParse({ ...valid, details: "  hola  " });
    expect(r.success && r.data.details).toBe("hola");
  });
});
