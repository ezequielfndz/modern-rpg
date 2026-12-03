import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";

vi.mock("next/navigation", () => ({ useRouter: () => ({ refresh: vi.fn(), push: vi.fn() }) }));

import { GameForm } from "./game-form";

const action = vi.fn();

describe("GameForm", () => {
  it("por defecto puntaje y reseña son del juego del editor, sin marca de comunidad", () => {
    const html = renderToStaticMarkup(<GameForm action={action} submitLabel="Guardar" />);

    expect(html).toContain("Puntaje (1 a 10)");
    expect(html).not.toContain("opcional");
    expect(html).not.toContain('name="from_community"');
  });

  it("con optionalReview marca puntaje y reseña como opcionales y avisa que es de la comunidad", () => {
    const html = renderToStaticMarkup(<GameForm action={action} submitLabel="Guardar" optionalReview />);

    expect(html).toContain("opcional");
    expect(html).toContain('name="from_community"');
    expect(html).toContain('value="1"');
  });

  it("un juego sin puntaje ni reseña no muestra 'null'", () => {
    const game = {
      id: "g1",
      slug: "x",
      title: "X",
      studio: "S",
      release_year: 2020,
      platforms: ["PC"],
      genres: ["RPG"],
      review_body: null,
      rating: null,
      cover_path: null,
    };
    const html = renderToStaticMarkup(<GameForm action={action} submitLabel="Guardar" game={game} optionalReview />);

    expect(html).not.toContain("null");
  });
});
