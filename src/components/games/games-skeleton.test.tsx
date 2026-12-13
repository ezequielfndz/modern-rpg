import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { GamesSkeleton } from "./games-skeleton";

describe("GamesSkeleton", () => {
  const html = renderToStaticMarkup(<GamesSkeleton />);

  it("avisa a los lectores de pantalla que está cargando", () => {
    expect(html).toMatch(/role="status"/);
    expect(html).toMatch(/aria-busy="true"/);
    expect(html).toContain("Cargando juegos…");
  });

  it("reserva el lugar de ocho tarjetas con la misma proporción que las reales", () => {
    expect(html.match(/data-skeleton="card"/g)).toHaveLength(8);
    expect(html.match(/aspect-\[3\/4\]/g)).toHaveLength(8);
  });

  it("reserva el lugar del filtro y de la cantidad de juegos", () => {
    expect(html).toContain('data-skeleton="filter"');
    expect(html).toContain('data-skeleton="count"');
  });

  it("la grilla usa las mismas columnas que la lista real", () => {
    expect(html).toContain("grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4");
  });

  it("no tiene enlaces ni botones: solo bloques decorativos escondidos de los lectores", () => {
    expect(html).not.toMatch(/<(a|button|input|select)\b/);
    expect(html).toMatch(/aria-hidden="true"/);
  });

  it("el pulso se apaga si la persona pidió menos movimiento", () => {
    expect(html).toContain("motion-safe:animate-pulse");
    expect(html).not.toMatch(/(?<!motion-safe:)animate-pulse/);
  });
});
