import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { BadgeChip } from "./badge-chip";
import type { Badge } from "@/lib/badges/types";

const badge: Badge = {
  slug: "pionero",
  name: "Pionero",
  description: "Tu cuenta es anterior al 1 de enero de 2027.",
  background: "pergamino_dorado",
  sort: 7,
  manual: false,
};

describe("BadgeChip", () => {
  it("muestra el nombre y una descripción en un tooltip", () => {
    const html = renderToStaticMarkup(<BadgeChip badge={badge} idPrefix="cabecera" />);

    expect(html).toContain("Pionero");
    expect(html).toMatch(/role="tooltip"[^>]*>Tu cuenta es anterior al 1 de enero de 2027\.</);
  });

  it("el tooltip está vinculado con la insignia para lectores de pantalla", () => {
    const html = renderToStaticMarkup(<BadgeChip badge={badge} idPrefix="cabecera" />);
    const id = /aria-describedby="([^"]+)"/.exec(html)?.[1];

    expect(id).toBe("cabecera-pionero");
    expect(html).toContain(`id="${id}"`);
  });

  it("se puede enfocar con el teclado o con el toque, y el tooltip aparece al enfocar y al pasar el cursor", () => {
    const html = renderToStaticMarkup(<BadgeChip badge={badge} idPrefix="cabecera" />);

    expect(html).toContain('tabindex="0"');
    expect(html).toContain("group-hover:visible");
    expect(html).toContain("group-focus-within:visible");
  });

  it("muestra el texto de la persona como texto, sin crear elementos", () => {
    const evil = { ...badge, name: "<b>x</b>", description: "<script>alert(1)</script>" };
    const html = renderToStaticMarkup(<BadgeChip badge={evil} idPrefix="a" />);

    expect(html).not.toContain("<script");
    expect(html).not.toContain("<b>x");
  });
});
