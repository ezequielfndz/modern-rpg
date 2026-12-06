import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { BadgeIcon } from "./badge-icon";

const SLUGS = [
  "primera_resena",
  "cronista",
  "cartografia",
  "cuatro_estrellas",
  "resena_semana",
  "leyenda_semanal",
  "pionero",
  "beta_tester",
];

describe("BadgeIcon", () => {
  it("dibuja un ícono propio para cada insignia, decorativo y distinto de los demás", () => {
    const seen = new Set<string>();
    for (const slug of SLUGS) {
      const html = renderToStaticMarkup(<BadgeIcon slug={slug} />);
      expect(html).toContain("<svg");
      expect(html).toContain('aria-hidden="true"');
      expect(html).toContain("currentColor");
      seen.add(html);
    }
    expect(seen.size).toBe(SLUGS.length);
  });

  it("una insignia nueva sin ícono usa uno genérico", () => {
    const html = renderToStaticMarkup(<BadgeIcon slug="nueva" />);
    expect(html).toContain("<svg");
    expect(html).toContain("<circle");
  });
});
