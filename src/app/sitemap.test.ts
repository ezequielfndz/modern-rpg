import { beforeEach, describe, expect, it, vi } from "vitest";

const listSlugs = vi.fn();
vi.mock("next/server", () => ({ connection: async () => undefined }));
vi.mock("@/lib/games/queries", () => ({ listSlugs: () => listSlugs() }));

import sitemap from "./sitemap";

beforeEach(() => {
  vi.clearAllMocks();
  listSlugs.mockResolvedValue(["chrono-trigger"]);
});

describe("sitemap", () => {
  it("lista las listas de discusiones y de sugerencias, pero no los formularios ni los hilos", async () => {
    const urls = (await sitemap()).map((entry) => entry.url);

    expect(urls.some((url) => url.endsWith("/discusiones"))).toBe(true);
    expect(urls.some((url) => url.endsWith("/sugerencias"))).toBe(true);
    expect(urls.some((url) => url.includes("/nuevo"))).toBe(false);
    expect(urls.some((url) => /\/discusiones\/./.test(url))).toBe(false);
  });

  it("lista la portada de la trivia, pero no las partidas ni los resultados", async () => {
    const urls = (await sitemap()).map((entry) => entry.url);

    expect(urls.some((url) => url.endsWith("/trivia"))).toBe(true);
    expect(urls.some((url) => url.includes("/trivia/"))).toBe(false);
  });

  it("conserva las páginas de siempre y los juegos", async () => {
    const urls = (await sitemap()).map((entry) => entry.url);

    for (const path of ["/juegos", "/reglas", "/semana", "/privacidad", "/terminos", "/juegos/chrono-trigger"]) {
      expect(urls.some((url) => url.endsWith(path))).toBe(true);
    }
  });

  it("si no se pueden leer los juegos igual devuelve las páginas fijas, con las nuevas", async () => {
    listSlugs.mockRejectedValue(new Error("sin base"));

    const urls = (await sitemap()).map((entry) => entry.url);

    expect(urls.some((url) => url.endsWith("/discusiones"))).toBe(true);
    expect(urls.some((url) => url.endsWith("/sugerencias"))).toBe(true);
  });
});
