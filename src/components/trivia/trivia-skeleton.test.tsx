import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { TriviaSkeleton } from "./trivia-skeleton";

describe("TriviaSkeleton", () => {
  const html = renderToStaticMarkup(<TriviaSkeleton />);

  it("avisa a los lectores de pantalla que está cargando", () => {
    expect(html).toMatch(/role="status"/);
    expect(html).toMatch(/aria-busy="true"/);
    expect(html).toContain("Cargando la trivia…");
  });

  it("reserva el lugar del panel de juego y de los dos rankings", () => {
    expect(html).toContain('data-skeleton="play"');
    expect(html.match(/data-skeleton="ranking"/g)).toHaveLength(2);
  });

  it("los rankings usan las mismas dos columnas que la página real", () => {
    expect(html).toContain("md:grid-cols-2");
  });

  it("no tiene enlaces ni botones y el pulso respeta el movimiento reducido", () => {
    expect(html).not.toMatch(/<(a|button|input|select)\b/);
    expect(html).not.toMatch(/(?<!motion-safe:)animate-pulse/);
  });
});
