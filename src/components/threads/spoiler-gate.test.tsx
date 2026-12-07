import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { SpoilerGate } from "./spoiler-gate";

describe("SpoilerGate", () => {
  it("antes de pulsar muestra un botón y no el texto", () => {
    const html = renderToStaticMarkup(<SpoilerGate text="El asesino es el mayordomo" />);

    expect(html).toContain("<button");
    expect(html).toContain("Mostrar spoilers");
    expect(html).toContain('aria-expanded="false"');
    expect(html).not.toContain("mayordomo");
  });

  it("avisa de qué se trata para quien usa lector de pantalla", () => {
    const html = renderToStaticMarkup(<SpoilerGate text="x" />);

    expect(html).toContain("Contiene spoilers");
  });
});
