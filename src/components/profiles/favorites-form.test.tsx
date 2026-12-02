import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";

vi.mock("@/lib/profiles/actions", () => ({ saveProfile: vi.fn(), setFavorite: vi.fn() }));

import { FavoritesForm } from "./favorites-form";

const games = [
  { id: "g1", title: "Baldur's Gate 3" },
  { id: "g2", title: "Chrono Trigger" },
];

describe("FavoritesForm", () => {
  it("tiene un selector por categoría, con su nombre", () => {
    const html = renderToStaticMarkup(<FavoritesForm games={games} current={{}} />);

    for (const label of ["Mejor historia", "Mejor jugabilidad", "Mejor banda sonora", "Mejor mundo"]) {
      expect(html).toContain(label);
    }
    expect(html.match(/<select/g)?.length).toBe(4);
  });

  it("cada selector ofrece 'Ninguno' y todos los juegos", () => {
    const html = renderToStaticMarkup(<FavoritesForm games={games} current={{}} />);

    expect(html.match(/>Ninguno</g)?.length).toBe(4);
    expect(html.match(/>Chrono Trigger</g)?.length).toBe(4);
    expect(html.match(/>Baldur&#x27;s Gate 3</g)?.length).toBe(4);
  });

  it("deja marcado el favorito actual de cada categoría", () => {
    const html = renderToStaticMarkup(<FavoritesForm games={games} current={{ historia: "g2" }} />);

    expect(html.match(/<option value="g2" selected="">/g)?.length).toBe(1);
  });

  it("sin juegos cargados avisa en vez de mostrar selectores vacíos", () => {
    const html = renderToStaticMarkup(<FavoritesForm games={[]} current={{}} />);

    expect(html).toContain("Todavía no hay juegos para elegir");
    expect(html).not.toContain("<select");
  });
});
