import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";

vi.mock("@/lib/reports/actions", () => ({ reportContent: vi.fn() }));

import { ReportButton } from "./report-button";

describe("ReportButton", () => {
  it("al principio solo muestra el botón, con el formulario cerrado", () => {
    const html = renderToStaticMarkup(<ReportButton targetType="review" targetId="r1" />);

    expect(html).toContain("Reportar");
    expect(html).toContain('aria-expanded="false"');
    expect(html).not.toContain("<form");
  });

  it("usa el texto indicado para el botón", () => {
    const html = renderToStaticMarkup(<ReportButton targetType="game" targetId="g1" label="Reportar este juego" />);

    expect(html).toContain("Reportar este juego");
  });
});
