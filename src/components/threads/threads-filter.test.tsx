import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { CategoryFilter } from "./threads-filter";

// Enlace simple: así la prueba no depende del enrutador de Next.
vi.mock("next/link", () => ({
  default: ({ href, children, ...rest }: { href: string; children: React.ReactNode }) => (
    <a href={href} {...rest}>
      {children}
    </a>
  ),
}));


describe("CategoryFilter", () => {
  it("ofrece Todas y cada categoría como enlace", () => {
    const html = renderToStaticMarkup(<CategoryFilter basePath="/discusiones" filters={{}} />);

    expect(html).toContain("Todas");
    expect(html).toContain('href="/discusiones?categoria=general"');
    expect(html).toContain('href="/discusiones?categoria=pregunta"');
    expect(html).toContain('href="/discusiones?categoria=guia"');
    expect(html).toContain("Guías y consejos");
  });

  it("marca la categoría activa con aria-current y no las demás", () => {
    const html = renderToStaticMarkup(<CategoryFilter basePath="/discusiones" filters={{ category: "pregunta" }} />);

    expect(html.match(/aria-current="page"/g)?.length).toBe(1);
    expect(html).toMatch(/aria-current="page"[^>]*>Preguntas</);
  });

  it("sin categoría activa marca Todas", () => {
    const html = renderToStaticMarkup(<CategoryFilter basePath="/discusiones" filters={{}} />);

    expect(html).toMatch(/aria-current="page"[^>]*>Todas</);
  });

  it("conserva el juego al cambiar de categoría y ofrece quitarlo", () => {
    const html = renderToStaticMarkup(
      <CategoryFilter basePath="/discusiones" filters={{ gameSlug: "elden-ring", category: "guia" }} gameTitle="Elden Ring" />,
    );

    expect(html).toContain('href="/discusiones?categoria=general&amp;juego=elden-ring"');
    expect(html).toContain("Juego: Elden Ring");
    expect(html).toContain('href="/discusiones?categoria=guia"');
  });
});
