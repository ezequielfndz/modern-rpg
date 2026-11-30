import { describe, expect, it } from "vitest";
import { filterGames, listGenres } from "./filter";
import type { GameSummary } from "./types";

function game(over: Partial<GameSummary>): GameSummary {
  return {
    id: "1",
    slug: "x",
    title: "X",
    studio: "Estudio",
    release_year: 2020,
    platforms: ["PC"],
    genres: ["JRPG"],
    rating: 8,
    cover_path: null,
    is_placeholder: false,
    ...over,
  };
}

const games = [
  game({ id: "1", title: "Pokémon Escarlata", studio: "Game Freak", genres: ["JRPG", "Aventura"] }),
  game({ id: "2", title: "Elden Ring", studio: "FromSoftware", genres: ["Action RPG"] }),
  game({ id: "3", title: "Baldur's Gate 3", studio: "Larian", genres: ["CRPG"] }),
];

describe("filterGames", () => {
  it("devuelve todo con filtros vacíos", () => {
    expect(filterGames(games, { query: "", genre: null })).toHaveLength(3);
  });
  it("ignora tildes y mayúsculas", () => {
    const r = filterGames(games, { query: "POKEMON", genre: null });
    expect(r.map((g) => g.id)).toEqual(["1"]);
  });
  it("también busca en el estudio y recorta espacios", () => {
    const r = filterGames(games, { query: "  fromsoftware ", genre: null });
    expect(r.map((g) => g.id)).toEqual(["2"]);
  });
  it("filtra por género sin distinguir mayúsculas", () => {
    const r = filterGames(games, { query: "", genre: "aventura" });
    expect(r.map((g) => g.id)).toEqual(["1"]);
  });
  it("combina texto y género", () => {
    expect(filterGames(games, { query: "elden", genre: "Action RPG" })).toHaveLength(1);
    expect(filterGames(games, { query: "elden", genre: "JRPG" })).toHaveLength(0);
  });
  it("no rompe con caracteres especiales", () => {
    expect(filterGames(games, { query: "(*[", genre: null })).toEqual([]);
  });
});

describe("listGenres", () => {
  it("devuelve los géneros sin repetir y ordenados", () => {
    const extra = [...games, game({ id: "4", genres: ["JRPG"] })];
    expect(listGenres(extra)).toEqual(["Action RPG", "Aventura", "CRPG", "JRPG"]);
  });
});
