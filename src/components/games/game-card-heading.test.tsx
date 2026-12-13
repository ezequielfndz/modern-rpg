import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import type { GameSummary } from "@/lib/games/types";
import { GameCard } from "./game-card";

vi.mock("next/image", () => ({
  // eslint-disable-next-line @next/next/no-img-element
  default: ({ src, alt }: { src: string; alt: string }) => <img src={src} alt={alt} />,
}));
vi.mock("next/link", () => ({
  default: ({ href, children }: { href: string; children: React.ReactNode }) => <a href={href}>{children}</a>,
}));

import { vi } from "vitest";

const game = {
  id: "g1",
  slug: "chrono-trigger",
  title: "Chrono Trigger",
  studio: "Square",
  release_year: 1995,
  genres: ["JRPG"],
  cover_path: null,
  rating: 9,
  is_placeholder: false,
  from_community: false,
} as unknown as GameSummary;

describe("GameCard: orden de los títulos", () => {
  it("el nombre del juego es un h2, porque la página de juegos tiene un h1 y no hay h2 antes", () => {
    const html = renderToStaticMarkup(<GameCard game={game} />);

    expect(html).toMatch(/<h2[^>]*>.*Chrono Trigger.*<\/h2>/);
    expect(html).not.toContain("<h3");
  });
});
