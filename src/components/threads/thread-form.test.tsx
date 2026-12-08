import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";

// El enrutador y las acciones se reemplazan: la prueba mira solo lo que se dibuja.
vi.mock("next/navigation", () => ({ useRouter: () => ({ push: vi.fn(), refresh: vi.fn() }) }));
vi.mock("@/lib/threads/actions", () => ({ createThread: vi.fn(), createReply: vi.fn(), deleteThread: vi.fn(), deleteReply: vi.fn() }));
vi.mock("@/lib/reports/actions", () => ({ reportContent: vi.fn() }));
vi.mock("next/link", () => ({
  default: ({ href, children, ...rest }: { href: string; children: React.ReactNode }) => (
    <a href={href} {...rest}>
      {children}
    </a>
  ),
}));

import { ThreadForm } from "./thread-form";

const games = [
  { id: "g1", title: "Elden Ring" },
  { id: "g2", title: "Chrono Trigger" },
];

describe("ThreadForm de discusión", () => {
  it("tiene título, categoría, juego, texto y casilla de spoilers, todos con etiqueta", () => {
    const html = renderToStaticMarkup(<ThreadForm kind="discusion" games={games} />);

    for (const label of ["Título", "Categoría", "Juego (opcional)", "Texto", "Contiene spoilers"]) {
      expect(html).toContain(label);
    }
    expect(html).toContain('type="checkbox"');
    expect(html).toContain("Publicar discusión");
  });

  it("ofrece las tres categorías y los juegos, más la opción de no elegir juego", () => {
    const html = renderToStaticMarkup(<ThreadForm kind="discusion" games={games} />);

    for (const text of ["General", "Preguntas", "Guías y consejos", "Elden Ring", "Chrono Trigger", "Ninguno"]) {
      expect(html).toContain(text);
    }
  });

  it("respeta los máximos de título y texto y los muestra", () => {
    const html = renderToStaticMarkup(<ThreadForm kind="discusion" games={games} />);

    expect(html).toContain('maxLength="120"');
    expect(html).toContain('maxLength="5000"');
    expect(html).toContain("0/120");
    expect(html).toContain("0/5000");
  });

  it("preselecciona el juego si viene de su ficha", () => {
    const html = renderToStaticMarkup(<ThreadForm kind="discusion" games={games} defaultGameId="g2" />);

    expect(html).toMatch(/<option value="g2" selected="">Chrono Trigger<\/option>/);
  });

  it("recuerda no poner spoilers en el título y enlaza a las reglas", () => {
    const html = renderToStaticMarkup(<ThreadForm kind="discusion" games={games} />);

    expect(html).toContain("Sin spoilers en el título");
    expect(html).toContain('href="/reglas"');
  });
});

describe("ThreadForm de sugerencia", () => {
  it("no pide categoría ni juego y cambia el botón", () => {
    const html = renderToStaticMarkup(<ThreadForm kind="sugerencia" />);

    expect(html).not.toContain("Categoría");
    expect(html).not.toContain("Juego (opcional)");
    expect(html).toContain("Enviar sugerencia");
    expect(html).toContain("Título");
    expect(html).toContain("Texto");
  });
});
