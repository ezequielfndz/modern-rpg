import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";

vi.mock("next/navigation", () => ({ useRouter: () => ({ refresh: vi.fn(), push: vi.fn() }) }));
vi.mock("@/lib/reports/moderation", () => ({ resolveReport: vi.fn(), dismissReport: vi.fn() }));
vi.mock("@/lib/threads/moderation", () => ({ setThreadHidden: vi.fn(), setThreadClosed: vi.fn(), setReplyHidden: vi.fn() }));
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

  it("un reporte de reseña o de juego no ofrece ocultar ni cerrar", () => {
    const html = renderToStaticMarkup(<ReportRow report={report} />);

    expect(html).not.toContain("Ocultar");
    expect(html).not.toContain("Cerrar");
  });

  it("un reporte de hilo ofrece ocultar y cerrar el hilo, además de resolver o descartar", () => {
    const thread: OpenReport = {
      ...report,
      target_type: "thread",
      target_id: "t1",
      target: {
        title: "Hilo de @beto: Guía",
        href: "/discusiones/t1",
        excerpt: "Texto del hilo",
        moderation: { kind: "thread", id: "t1", hidden: false, closed: false },
      },
    };
    const html = renderToStaticMarkup(<ReportRow report={thread} />);

    expect(html).toContain("Ocultar hilo");
    expect(html).toContain("Cerrar hilo");
    expect(html).toContain("Resuelto");
    expect(html).toContain("Descartar");
    expect(html).not.toContain("Oculto<");
  });

  it("si el hilo ya está oculto y cerrado lo dice en texto y ofrece revertirlo", () => {
    const thread: OpenReport = {
      ...report,
      target_type: "thread",
      target_id: "t1",
      target: {
        title: "Hilo de @beto: Guía",
        href: "/discusiones/t1",
        excerpt: "Texto del hilo",
        moderation: { kind: "thread", id: "t1", hidden: true, closed: true },
      },
    };
    const html = renderToStaticMarkup(<ReportRow report={thread} />);

    expect(html).toContain("Oculto");
    expect(html).toContain("Cerrado");
    expect(html).toContain("Mostrar hilo");
    expect(html).toContain("Reabrir hilo");
  });

  it("un reporte de respuesta ofrece ocultar la respuesta y no cerrar", () => {
    const reply: OpenReport = {
      ...report,
      target_type: "reply",
      target_id: "p1",
      target: {
        title: "Respuesta de @carla en Guía",
        href: "/discusiones/t1#respuesta-p1",
        excerpt: "Una respuesta",
        moderation: { kind: "reply", id: "p1", hidden: false },
      },
    };
    const html = renderToStaticMarkup(<ReportRow report={reply} />);

    expect(html).toContain("Ocultar respuesta");
    expect(html).not.toContain("Cerrar");
  });
});
