import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";

vi.mock("@/components/decor/arcane-backdrop", () => ({ ArcaneBackdrop: () => null }));
vi.mock("next/link", () => ({
  default: ({ href, children, ...rest }: { href: string; children: React.ReactNode }) => (
    <a href={href} {...rest}>
      {children}
    </a>
  ),
}));

import RulesPage from "./page";

const html = renderToStaticMarkup(<RulesPage />);
// El apartado nuevo, desde su título hasta el siguiente.
const section = html.slice(html.indexOf("Discusiones y sugerencias"), html.indexOf("Reportes</h2>"));

describe("Reglas: Discusiones y sugerencias", () => {
  it("tiene su propio apartado, antes de Reportes", () => {
    expect(html).toMatch(/<h2[^>]*>Discusiones y sugerencias<\/h2>/);
    expect(html.indexOf("Discusiones y sugerencias")).toBeLessThan(html.indexOf("Reportes</h2>"));
  });

  it("dice de qué se puede hablar y que las sugerencias son para mejorar el sitio", () => {
    expect(section).toMatch(/videojuegos/);
    expect(section).toMatch(/guías/i);
    expect(section).toMatch(/sugerencias/i);
  });

  it("explica los spoilers: el título nunca los lleva y el texto se tapa", () => {
    expect(section).toMatch(/spoilers/i);
    expect(section).toMatch(/título/i);
    expect(section).toMatch(/Contiene spoilers/);
  });

  it("explica el spam, los límites diarios y que los enlaces no se pueden clickear", () => {
    expect(section).toMatch(/spam/i);
    expect(section).toContain("3 hilos");
    expect(section).toContain("20 respuestas");
    expect(section).toMatch(/enlaces/i);
    expect(section).toMatch(/texto plano/i);
  });

  it("explica qué se oculta, qué se cierra y que no hay mensajes privados", () => {
    expect(section).toMatch(/oculta/i);
    expect(section).toMatch(/cierra|cerrar/i);
    expect(section).toMatch(/mensajes privados/i);
  });

  it("los reportes incluyen ahora hilos y respuestas", () => {
    const reportes = html.slice(html.indexOf("Reportes</h2>"));

    expect(reportes).toMatch(/hilo|discusi/i);
    expect(reportes).toMatch(/respuesta/i);
  });

  it("conserva los apartados de antes", () => {
    for (const title of ["Portadas", "Reseñas y perfiles", "Propuestas de juegos", "Reseña de la semana", "Insignias y fondos"]) {
      expect(html).toContain(`>${title}</h2>`);
    }
  });
});
