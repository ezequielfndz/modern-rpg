import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";

vi.mock("next/link", () => ({
  default: ({ href, children, ...rest }: { href: string; children: React.ReactNode }) => (
    <a href={href} {...rest}>
      {children}
    </a>
  ),
}));

import { EditorScore, GameReview, ProposedBy } from "./game-review";

describe("EditorScore", () => {
  it("muestra el puntaje con 'de 10' para lectores de pantalla", () => {
    const html = renderToStaticMarkup(<EditorScore rating={9} />);

    expect(html).toContain("9");
    expect(html).toContain("de 10");
  });

  it("sin puntaje dice que todavía no hay", () => {
    const html = renderToStaticMarkup(<EditorScore rating={null} />);

    expect(html).toContain("Todavía sin puntaje");
    expect(html).not.toContain("null");
  });
});

describe("GameReview", () => {
  it("muestra el texto de la reseña", () => {
    const html = renderToStaticMarkup(<GameReview body="Una joya." />);

    expect(html).toContain("Reseña");
    expect(html).toContain("Una joya.");
  });

  it("sin reseña dice 'Todavía sin reseña del editor'", () => {
    for (const body of [null, "", "   "]) {
      const html = renderToStaticMarkup(<GameReview body={body} />);
      expect(html).toContain("Todavía sin reseña del editor");
    }
  });

  it("muestra HTML como texto", () => {
    const html = renderToStaticMarkup(<GameReview body="<script>x</script>" />);

    expect(html).not.toContain("<script>");
  });
});

describe("ProposedBy", () => {
  it("enlaza al perfil de quien propuso el juego", () => {
    const html = renderToStaticMarkup(<ProposedBy username="ezequiel" />);

    expect(html).toContain("Propuesto por");
    expect(html).toContain('href="/u/ezequiel"');
    expect(html).toContain("@ezequiel");
  });

  it("sin usuario no muestra nada", () => {
    expect(renderToStaticMarkup(<ProposedBy username={null} />)).toBe("");
  });
});
