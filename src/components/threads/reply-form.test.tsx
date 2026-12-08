import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";

// El enrutador y las acciones se reemplazan: la prueba mira solo lo que se dibuja.
vi.mock("next/navigation", () => ({ useRouter: () => ({ push: vi.fn(), refresh: vi.fn() }) }));
vi.mock("@/lib/threads/actions", () => ({ createThread: vi.fn(), createReply: vi.fn(), deleteThread: vi.fn(), deleteReply: vi.fn() }));
vi.mock("@/lib/reports/actions", () => ({ reportContent: vi.fn() }));
vi.mock("next/link", () => ({
  default: ({ href, children, ...rest }: { href: string; children: React.ReactNode }) => (
    <a href={href} {...rest}>
      {children}
    </a>
  ),
}));

import { ReplyForm } from "./reply-form";
import { ReplyBox } from "./reply-box";

describe("ReplyForm", () => {
  it("tiene el texto con etiqueta y máximo, la casilla de spoilers y el botón", () => {
    const html = renderToStaticMarkup(<ReplyForm threadId="t1" />);

    expect(html).toContain("Tu respuesta");
    expect(html).toContain('maxLength="3000"');
    expect(html).toContain("0/3000");
    expect(html).toContain('type="checkbox"');
    expect(html).toContain("Contiene spoilers");
    expect(html).toContain("Responder");
  });
});

describe("ReplyBox", () => {
  it("sin sesión invita a iniciar sesión y vuelve al hilo", () => {
    const html = renderToStaticMarkup(<ReplyBox threadId="t1" signedIn={false} closed={false} />);

    expect(html).toContain("Iniciá sesión para participar");
    expect(html).toContain('href="/login?next=%2Fdiscusiones%2Ft1"');
    expect(html).not.toContain("<form");
  });

  it("en un hilo cerrado no hay formulario", () => {
    const html = renderToStaticMarkup(<ReplyBox threadId="t1" signedIn={true} closed={true} />);

    expect(html).not.toContain("<form");
  });

  it("con sesión y hilo abierto muestra el formulario", () => {
    const html = renderToStaticMarkup(<ReplyBox threadId="t1" signedIn={true} closed={false} />);

    expect(html).toContain("<form");
    expect(html).toContain("Responder");
  });
});
