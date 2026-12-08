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

import TermsPage from "./page";

describe("Términos del servicio", () => {
  const html = renderToStaticMarkup(<TermsPage />);

  it("incluye participar en discusiones entre lo que pide una cuenta", () => {
    expect(html).toMatch(/discusiones/i);
  });

  it("dice que lo publicado por las personas es público y de quien lo escribe", () => {
    const publicado = html.slice(html.indexOf("Lo que publicás"), html.indexOf("Moderación</h2>"));

    expect(publicado).toMatch(/discusiones, sugerencias y respuestas/i);
    expect(publicado).toMatch(/públic/i);
  });

  it("la moderación puede ocultar o cerrar discusiones", () => {
    const moderacion = html.slice(html.indexOf("Moderación</h2>"), html.indexOf("Sin garantías"));

    expect(moderacion).toMatch(/ocultar/i);
    expect(moderacion).toMatch(/cerrar/i);
  });

  it("las opiniones de discusiones y respuestas son de quienes las escriben, y la fecha es nueva", () => {
    const garantias = html.slice(html.indexOf("Sin garantías"));

    expect(garantias).toMatch(/discusiones/i);
    expect(html).toContain("8 de diciembre de 2026");
  });

  it("conserva los apartados de antes", () => {
    for (const title of ["Tu cuenta", "Lo que publicás", "Moderación", "Sin garantías", "Contacto"]) {
      expect(html).toContain(`>${title}</h2>`);
    }
  });
});
