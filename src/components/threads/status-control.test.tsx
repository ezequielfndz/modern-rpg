import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";

// El enrutador y la acción se reemplazan: la prueba mira solo lo que se dibuja.
vi.mock("next/navigation", () => ({ useRouter: () => ({ push: vi.fn(), refresh: vi.fn() }) }));
vi.mock("@/lib/threads/actions", () => ({ setSuggestionStatus: vi.fn() }));

import { StatusControl } from "./status-control";

describe("StatusControl", () => {
  it("es un selector con etiqueta que ofrece los cuatro estados", () => {
    const html = renderToStaticMarkup(<StatusControl threadId="t1" current="pendiente" />);

    expect(html).toContain("<select");
    expect(html).toContain("Estado de la sugerencia");
    for (const label of ["Pendiente", "En estudio", "Hecha", "Descartada"]) expect(html).toContain(`>${label}<`);
    expect(html).toContain('value="en_estudio"');
  });

  it("deja elegido el estado actual", () => {
    const html = renderToStaticMarkup(<StatusControl threadId="t1" current="hecha" />);

    expect(html.match(/selected=""/g)?.length).toBe(1);
    expect(html).toMatch(/<option value="hecha" selected=""/);
  });

  it("tiene una zona que avisa el resultado a los lectores de pantalla", () => {
    const html = renderToStaticMarkup(<StatusControl threadId="t1" current="pendiente" />);

    expect(html).toContain('aria-live="polite"');
  });
});
