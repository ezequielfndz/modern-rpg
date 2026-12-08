import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";

// La reseña destacada lee datos: se reemplaza para mirar solo lo que dibuja la portada.
vi.mock("@/components/votes/featured-review", () => ({ FeaturedReview: () => null }));
vi.mock("@/components/decor/arcane-backdrop", () => ({ ArcaneBackdrop: () => null }));
vi.mock("next/link", () => ({
  default: ({ href, children, ...rest }: { href: string; children: React.ReactNode }) => (
    <a href={href} {...rest}>
      {children}
    </a>
  ),
}));

import Home from "./page";

describe("Portada: invitación a la comunidad", () => {
  const html = renderToStaticMarkup(<Home />);
  const band = html.slice(html.indexOf('aria-labelledby="comunidad"'), html.indexOf('aria-labelledby="invitacion"'));

  it("tiene una banda propia con título", () => {
    expect(html).toContain('aria-labelledby="comunidad"');
    expect(html).toMatch(/<h2 id="comunidad"[^>]*>Conversá con la comunidad<\/h2>/);
  });

  it("la banda invita a las discusiones y a las sugerencias", () => {
    expect(band).toMatch(/<a href="\/discusiones"[^>]*>Ir a las discusiones<\/a>/);
    expect(band).toMatch(/<a href="\/sugerencias"[^>]*>Ver las sugerencias<\/a>/);
    expect(band).toMatch(/preguntas|guías|consejos/i);
  });

  it("conserva las bandas de siempre", () => {
    expect(html).toContain('aria-labelledby="falta-juego"');
    expect(html).toContain('aria-labelledby="invitacion"');
    expect(html).toContain('href="/aportes/nuevo"');
  });
});
