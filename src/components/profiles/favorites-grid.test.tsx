import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";

vi.mock("next/image", () => ({
  // eslint-disable-next-line @next/next/no-img-element
  default: ({ src, alt }: { src: string; alt: string }) => <img src={src} alt={alt} />,
}));
vi.mock("next/link", () => ({
  default: ({ href, children, ...rest }: { href: string; children: React.ReactNode }) => (
    <a href={href} {...rest}>
      {children}
    </a>
  ),
}));

import { FavoritesGrid } from "./favorites-grid";
import type { FavoriteGame } from "@/lib/profiles/types";

const favorites: FavoriteGame[] = [
  { category: "historia", game: { slug: "chrono-trigger", title: "Chrono Trigger", cover_path: null } },
  { category: "mundo", game: { slug: "baldurs-gate-3", title: "Baldur's Gate 3", cover_path: null } },
];

describe("FavoritesGrid", () => {
  it("muestra las cuatro categorías, con el juego elegido y enlace a su página", () => {
    const html = renderToStaticMarkup(<FavoritesGrid favorites={favorites} />);

    for (const label of ["Mejor historia", "Mejor jugabilidad", "Mejor banda sonora", "Mejor mundo"]) {
      expect(html).toContain(label);
    }
    expect(html).toContain('href="/juegos/chrono-trigger"');
    expect(html).toContain("Chrono Trigger");
    expect(html).toContain('href="/juegos/baldurs-gate-3"');
  });

  it("las categorías sin elegir dicen 'Sin elegir'", () => {
    const html = renderToStaticMarkup(<FavoritesGrid favorites={favorites} />);
    expect(html.match(/Sin elegir/g)?.length).toBe(2);
  });

  it("sin ningún favorito invita a elegir en vez de mostrar un hueco", () => {
    const html = renderToStaticMarkup(<FavoritesGrid favorites={[]} />);
    expect(html).toContain("Todavía no eligió juegos favoritos");
    expect(html).not.toContain("Sin elegir");
  });

  it("muestra la portada cuando el juego la tiene", () => {
    const withCover: FavoriteGame[] = [
      { category: "historia", game: { slug: "a", title: "A", cover_path: "games/a.png" } },
    ];
    const html = renderToStaticMarkup(<FavoritesGrid favorites={withCover} coverBase="https://x.supabase.co" />);
    expect(html).toContain("https://x.supabase.co/storage/v1/object/public/covers/games/a.png");
  });
});
