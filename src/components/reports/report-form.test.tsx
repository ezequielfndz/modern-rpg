import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";

vi.mock("@/lib/reports/actions", () => ({ reportContent: vi.fn() }));

import { ReportForm } from "./report-form";

describe("ReportForm", () => {
  it("ofrece los cinco motivos en español", () => {
    const html = renderToStaticMarkup(<ReportForm targetType="game" targetId="g1" onDone={() => {}} />);

    for (const label of [
      "Contenido ilegal",
      "Contenido sexual o inapropiado",
      "Spam o publicidad",
      "Infringe derechos de autor",
      "Otro motivo",
    ]) {
      expect(html).toContain(label);
    }
  });

  it("el detalle es opcional y tiene un máximo de 500 caracteres", () => {
    const html = renderToStaticMarkup(<ReportForm targetType="game" targetId="g1" onDone={() => {}} />);

    expect(html).toContain("opcional");
    expect(html).toContain('maxLength="500"');
  });

  it("tiene botón para enviar y para cancelar", () => {
    const html = renderToStaticMarkup(<ReportForm targetType="review" targetId="r1" onDone={() => {}} />);

    expect(html).toContain("Enviar reporte");
    expect(html).toContain("Cancelar");
  });
});
