import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";

vi.mock("next/navigation", () => ({ useRouter: () => ({ refresh: vi.fn(), push: vi.fn() }) }));
vi.mock("@/lib/reports/moderation", () => ({ resolveReport: vi.fn(), dismissReport: vi.fn() }));
vi.mock("next/link", () => ({
  default: ({ href, children, ...rest }: { href: string; children: React.ReactNode }) => (
    <a href={href} {...rest}>
      {children}
    </a>
  ),
}));

import { ReportRow } from "./report-row";
import type { OpenReport } from "@/lib/reports/types";

const report: OpenReport = {
  id: "r1",
  target_type: "review",
  target_id: "v1",
  reason: "spam",
  details: "Es publicidad de otra página.",
  created_at: "2026-12-02T10:00:00Z",
  reporter: { username: "ana" },
  target: { title: "Reseña de @beto en Chrono Trigger", href: "/juegos/chrono", excerpt: "Comprá en mi sitio" },
};

describe("ReportRow", () => {
  it("muestra el motivo, el detalle, quién reportó y el contenido con su enlace", () => {
    const html = renderToStaticMarkup(<ReportRow report={report} />);

    expect(html).toContain("Spam o publicidad");
    expect(html).toContain("Es publicidad de otra página.");
    expect(html).toContain("@ana");
    expect(html).toContain("Reseña de @beto en Chrono Trigger");
    expect(html).toContain('href="/juegos/chrono"');
    expect(html).toContain("Comprá en mi sitio");
  });

  it("ofrece Resuelto y Descartar", () => {
    const html = renderToStaticMarkup(<ReportRow report={report} />);

    expect(html).toContain("Resuelto");
    expect(html).toContain("Descartar");
  });

  it("si el contenido ya no existe lo avisa", () => {
    const html = renderToStaticMarkup(<ReportRow report={{ ...report, target: null }} />);

    expect(html).toContain("El contenido ya no existe");
    expect(html).not.toContain("null");
  });

  it("sin detalle ni usuario no muestra 'null'", () => {
    const html = renderToStaticMarkup(<ReportRow report={{ ...report, details: null, reporter: null }} />);

    expect(html).not.toContain("null");
  });

  it("muestra HTML como texto", () => {
    const html = renderToStaticMarkup(
      <ReportRow report={{ ...report, details: "<script>x</script>", target: { ...report.target!, excerpt: "<b>y</b>" } }} />,
    );

    expect(html).not.toContain("<script>");
    expect(html).not.toContain("<b>y</b>");
  });
});
