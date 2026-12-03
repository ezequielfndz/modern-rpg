import { describe, expect, it } from "vitest";
import { gameJsonLd } from "./jsonld";
import type { GamePublic } from "./types";

const game: GamePublic = {
  id: "g1",
  slug: "baldurs-gate-3",
  title: "Baldur's Gate 3",
  studio: "Larian",
  release_year: 2023,
  platforms: ["PC"],
  genres: ["RPG"],
  rating: 10,
  cover_path: null,
  is_placeholder: false,
  review_body: "Excelente.",
  proposed_by_username: null,
};

describe("gameJsonLd", () => {
  it("arma la reseña con puntaje y autor", () => {
    const data = JSON.parse(gameJsonLd(game) ?? "null");

    expect(data["@type"]).toBe("Review");
    expect(data.itemReviewed.name).toBe("Baldur's Gate 3");
    expect(data.reviewRating.ratingValue).toBe(10);
    expect(data.author.name).toBe("Ezequiel");
  });

  it("no genera datos de reseña si el editor no puntuó el juego", () => {
    expect(gameJsonLd({ ...game, rating: null, review_body: null })).toBeNull();
  });

  it("no los genera para los juegos de ejemplo", () => {
    expect(gameJsonLd({ ...game, is_placeholder: true })).toBeNull();
  });

  it("escapa '<' para que el contenido no cierre la etiqueta script", () => {
    const json = gameJsonLd({ ...game, title: "</script><b>" }) ?? "";

    expect(json).not.toContain("<");
    expect(json).toContain("\\u003c");
  });
});
