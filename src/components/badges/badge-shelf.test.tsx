import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { BadgeShelf } from "./badge-shelf";
import type { Badge, EarnedBadge } from "@/lib/badges/types";

const catalog: Badge[] = [
  { slug: "primera_resena", name: "Primera reseña", description: "Publicá tu primera reseña.", background: "brasas", sort: 1, manual: false },
  { slug: "pionero", name: "Pionero", description: "Tu cuenta es anterior al 1 de enero de 2027.", background: "pergamino_dorado", sort: 7, manual: false },
  { slug: "beta_tester", name: "Beta tester", description: "Probaste Modern RPG antes que nadie.", background: "plano", sort: 8, manual: true },
];
const earned: EarnedBadge[] = [{ badge_slug: "pionero", earned_at: "2026-12-03T15:00:00Z" }];

describe("BadgeShelf", () => {
  it("muestra todas las insignias del catálogo y cuántas ganó", () => {
    const html = renderToStaticMarkup(<BadgeShelf catalog={catalog} earned={earned} />);

    expect(html).toContain("Primera reseña");
    expect(html).toContain("Pionero");
    expect(html).toContain("Beta tester");
    expect(html).toContain("1 de 3");
  });

  it("marca las ganadas con su fecha y las demás como bloqueadas", () => {
    const html = renderToStaticMarkup(<BadgeShelf catalog={catalog} earned={earned} />);

    expect(html).toContain("Ganada el 3 de diciembre de 2026");
    expect(html).toContain("Bloqueada");
  });

  it("la descripción de las bloqueadas explica cómo conseguirlas", () => {
    const html = renderToStaticMarkup(<BadgeShelf catalog={catalog} earned={earned} />);

    expect(html).toContain("Publicá tu primera reseña.");
  });

  it("a las manuales bloqueadas les aclara que las entrega el equipo", () => {
    const html = renderToStaticMarkup(<BadgeShelf catalog={catalog} earned={earned} />);

    expect(html).toContain("La entrega el equipo a mano");
    expect(renderToStaticMarkup(<BadgeShelf catalog={catalog} earned={[...earned, { badge_slug: "beta_tester", earned_at: "2026-12-04T00:00:00Z" }]} />)).not.toContain("La entrega el equipo a mano");
  });

  it("cuenta qué fondo desbloquea cada insignia", () => {
    const html = renderToStaticMarkup(<BadgeShelf catalog={catalog} earned={earned} />);

    expect(html).toContain("Desbloquea el fondo «Brasas»");
    expect(html).toContain("Desbloquea el fondo «Pergamino dorado»");
  });

  it("sin catálogo no dibuja nada", () => {
    expect(renderToStaticMarkup(<BadgeShelf catalog={[]} earned={[]} />)).toBe("");
  });
});
