import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { Footer } from "./footer";

vi.mock("next/link", () => ({
  default: ({ href, children, ...rest }: { href: string; children: React.ReactNode }) => (
    <a href={href} {...rest}>
      {children}
    </a>
  ),
}));

describe("Footer", () => {
  it("enlaza a las discusiones y a las sugerencias en la columna Comunidad", () => {
    const html = renderToStaticMarkup(<Footer />);
    const comunidad = html.slice(html.indexOf("Comunidad"), html.indexOf("Proyecto"));

    expect(comunidad).toMatch(/<a href="\/discusiones"[^>]*>Discusiones<\/a>/);
    expect(comunidad).toMatch(/<a href="\/sugerencias"[^>]*>Sugerencias<\/a>/);
  });

  it("conserva los enlaces de siempre", () => {
    const html = renderToStaticMarkup(<Footer />);

    for (const href of ["/juegos", "/login", "/semana", "/aportes/nuevo", "/reglas", "/privacidad", "/terminos"]) {
      expect(html).toContain(`href="${href}"`);
    }
    expect(html).toContain("github.com/ezequielfndz/modern-rpg");
  });
});
