import type { GamePublic } from "./types";

// Datos estructurados de reseña para buscadores. No hay para juegos de ejemplo ni sin puntaje del editor.
// Se escapa "<" para que el contenido no pueda cerrar la etiqueta <script>.
export function gameJsonLd(game: GamePublic): string | null {
  if (game.is_placeholder || game.rating === null) return null;

  return JSON.stringify({
    "@context": "https://schema.org",
    "@type": "Review",
    itemReviewed: {
      "@type": "VideoGame",
      name: game.title,
      genre: game.genres,
      gamePlatform: game.platforms,
      publisher: { "@type": "Organization", name: game.studio },
    },
    reviewRating: { "@type": "Rating", ratingValue: game.rating, bestRating: 10, worstRating: 1 },
    author: { "@type": "Person", name: "Ezequiel" },
  }).replace(/</g, "\\u003c");
}
