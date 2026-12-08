import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";

// El enrutador y las acciones se reemplazan: la prueba mira solo lo que se dibuja.
vi.mock("next/navigation", () => ({ useRouter: () => ({ push: vi.fn(), refresh: vi.fn() }) }));
vi.mock("@/lib/threads/moderation", () => ({ setThreadHidden: vi.fn(), setThreadClosed: vi.fn(), setReplyHidden: vi.fn() }));

import { ModerationButtons } from "./moderation-buttons";

describe("ModerationButtons de un hilo", () => {
  it("un hilo visible y abierto ofrece ocultar y cerrar", () => {
    const html = renderToStaticMarkup(<ModerationButtons target={{ kind: "thread", id: "t1", hidden: false, closed: false }} />);

    expect(html).toContain("Ocultar hilo");
    expect(html).toContain("Cerrar hilo");
    expect(html).not.toContain("Mostrar hilo");
    expect(html).not.toContain("Reabrir hilo");
  });

  it("un hilo oculto ofrece mostrarlo y uno cerrado ofrece reabrirlo", () => {
    const html = renderToStaticMarkup(<ModerationButtons target={{ kind: "thread", id: "t1", hidden: true, closed: true }} />);

    expect(html).toContain("Mostrar hilo");
    expect(html).toContain("Reabrir hilo");
    expect(html).not.toContain("Ocultar hilo");
    expect(html).not.toContain("Cerrar hilo");
  });

  it("los botones son de tipo button y hay una zona que avisa el resultado", () => {
    const html = renderToStaticMarkup(<ModerationButtons target={{ kind: "thread", id: "t1", hidden: false, closed: false }} />);

    expect(html.match(/type="button"/g)?.length).toBe(2);
    expect(html).toContain('aria-live="polite"');
  });
});

describe("ModerationButtons de una respuesta", () => {
  it("ofrece ocultar o mostrar la respuesta, y nunca cerrar", () => {
    const visible = renderToStaticMarkup(<ModerationButtons target={{ kind: "reply", id: "r1", hidden: false }} />);
    expect(visible).toContain("Ocultar respuesta");
    expect(visible).not.toContain("Cerrar");

    const hidden = renderToStaticMarkup(<ModerationButtons target={{ kind: "reply", id: "r1", hidden: true }} />);
    expect(hidden).toContain("Mostrar respuesta");
    expect(hidden).not.toContain("Ocultar respuesta");
  });
});
