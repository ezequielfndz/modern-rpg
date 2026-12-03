import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";

vi.mock("next/link", () => ({
  default: ({ href, children, ...rest }: { href: string; children: React.ReactNode }) => (
    <a href={href} {...rest}>
      {children}
    </a>
  ),
}));
vi.mock("next/image", () => ({
  default: (props: { src: string; alt: string }) => (
    // eslint-disable-next-line @next/next/no-img-element
    <img src={props.src} alt={props.alt} />
  ),
}));

import { GameCard } from "./game-card";
import type { GameSummary } from "@/lib/games/types";

const game: GameSummary = {
  id: "g1",
  slug: "chrono-trigger",
  title: "Chrono Trigger",
  studio: "Square",
  release_year: 1995,
  platforms: ["SNES"],
  genres: ["JRPG"],
  rating: 10,
  cover_path: null,
  is_placeholder: false,
};

describe("GameCard", () => {
  it("muestra el puntaje con su lectura para lectores de pantalla", () => {
    const html = renderToStaticMarkup(<GameCard game={game} />);

    expect(html).toContain("10");
    expect(html).toContain("de 10");
  });

  it("sin puntaje del editor no muestra ninguna insignia de nota", () => {
    const html = renderToStaticMarkup(<GameCard game={{ ...game, rating: null, from_community: true }} />);

    expect(html).not.toContain("de 10");
    expect(html).not.toContain("null");
    expect(html).not.toContain("bg-primary");
  });

  it("un juego de la comunidad lo indica", () => {
    const html = renderToStaticMarkup(<GameCard game={{ ...game, rating: null, from_community: true }} />);

    expect(html).toContain("Comunidad");
  });

  it("un juego del editor no dice Comunidad", () => {
    expect(renderToStaticMarkup(<GameCard game={game} />)).not.toContain("Comunidad");
  });

  it("sigue enlazando a la ficha del juego", () => {
    const html = renderToStaticMarkup(<GameCard game={{ ...game, rating: null }} />);

    expect(html).toContain('href="/juegos/chrono-trigger"');
  });
});
