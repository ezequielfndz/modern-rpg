import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";

// El enrutador y las acciones se reemplazan: la prueba mira solo lo que se dibuja.
vi.mock("next/navigation", () => ({ useRouter: () => ({ push: vi.fn(), refresh: vi.fn() }) }));
vi.mock("@/lib/threads/actions", () => ({ createThread: vi.fn(), createReply: vi.fn(), deleteThread: vi.fn(), deleteReply: vi.fn() }));
vi.mock("@/lib/reports/actions", () => ({ reportContent: vi.fn() }));
vi.mock("@/lib/threads/moderation", () => ({ setThreadHidden: vi.fn(), setThreadClosed: vi.fn(), setReplyHidden: vi.fn() }));
vi.mock("next/link", () => ({
  default: ({ href, children, ...rest }: { href: string; children: React.ReactNode }) => (
    <a href={href} {...rest}>
      {children}
    </a>
  ),
}));

import { ReplyList } from "./reply-list";
import { ThreadActions } from "./thread-actions";
import type { Reply, ThreadDetail } from "@/lib/threads/types";

const thread = (over: Partial<ThreadDetail> = {}): ThreadDetail => ({
  id: "t1",
  author_id: "u1",
  kind: "discusion",
  category: "guia",
  status: null,
  title: "Guía de inicio",
  body: "El texto del hilo.",
  spoiler: false,
  closed: false,
  hidden: false,
  created_at: "2026-12-05T12:00:00Z",
  last_activity_at: "2026-12-06T12:00:00Z",
  author: { username: "ana", display_name: "Ana" },
  game: null,
  reply_count: 0,
  ...over,
});

const reply = (over: Partial<Reply> = {}): Reply => ({
  id: "r1",
  thread_id: "t1",
  author_id: "u2",
  body: "Una respuesta.",
  spoiler: false,
  hidden: false,
  created_at: "2026-12-06T13:00:00Z",
  author: { username: "beto" },
  ...over,
});

const own = { id: "u1", isAdmin: false };
const other = { id: "u3", isAdmin: false };
const admin = { id: "a1", isAdmin: true };

describe("ThreadActions", () => {
  it("sin sesión no ofrece nada", () => {
    const html = renderToStaticMarkup(<ThreadActions thread={thread()} viewer={null} />);

    expect(html).not.toContain("Borrar");
    expect(html).not.toContain("Reportar");
  });

  it("quien lo escribió puede borrarlo, pero no reportarlo", () => {
    const html = renderToStaticMarkup(<ThreadActions thread={thread()} viewer={own} />);

    expect(html).toContain("Borrar hilo");
    expect(html).not.toContain("Reportar");
  });

  it("otra persona con sesión puede reportarlo, pero no borrarlo", () => {
    const html = renderToStaticMarkup(<ThreadActions thread={thread()} viewer={other} />);

    expect(html).toContain("Reportar");
    expect(html).not.toContain("Borrar hilo");
  });

  it("el administrador puede borrarlo", () => {
    expect(renderToStaticMarkup(<ThreadActions thread={thread()} viewer={admin} />)).toContain("Borrar hilo");
  });

  it("el administrador puede ocultarlo y cerrarlo; nadie más ve esos botones", () => {
    const html = renderToStaticMarkup(<ThreadActions thread={thread()} viewer={admin} />);
    expect(html).toContain("Ocultar hilo");
    expect(html).toContain("Cerrar hilo");

    for (const viewer of [null, own, other]) {
      const other_html = renderToStaticMarkup(<ThreadActions thread={thread()} viewer={viewer} />);
      expect(other_html).not.toContain("Ocultar hilo");
      expect(other_html).not.toContain("Cerrar hilo");
    }
  });

  it("para un hilo oculto y cerrado el administrador ve mostrarlo y reabrirlo", () => {
    const html = renderToStaticMarkup(<ThreadActions thread={thread({ hidden: true, closed: true })} viewer={admin} />);

    expect(html).toContain("Mostrar hilo");
    expect(html).toContain("Reabrir hilo");
  });
});

describe("ReplyList con acciones", () => {
  it("sin viewer (o sin sesión) no muestra acciones", () => {
    expect(renderToStaticMarkup(<ReplyList replies={[reply()]} />)).not.toContain("Reportar");
    expect(renderToStaticMarkup(<ReplyList replies={[reply()]} viewer={null} />)).not.toContain("Borrar");
  });

  it("la autora o el autor puede borrar su respuesta y no reportarla", () => {
    const html = renderToStaticMarkup(<ReplyList replies={[reply({ author_id: "u3" })]} viewer={other} />);

    expect(html).toContain("Borrar");
    expect(html).not.toContain("Reportar");
  });

  it("otra persona puede reportarla y no borrarla", () => {
    const html = renderToStaticMarkup(<ReplyList replies={[reply()]} viewer={other} />);

    expect(html).toContain("Reportar");
    expect(html).not.toContain("Borrar");
  });

  it("el administrador puede borrar y reportar cualquiera", () => {
    const html = renderToStaticMarkup(<ReplyList replies={[reply()]} viewer={admin} />);

    expect(html).toContain("Borrar");
  });

  it("el administrador puede ocultar una respuesta y mostrar una oculta; el resto no ve esos botones", () => {
    const html = renderToStaticMarkup(<ReplyList replies={[reply(), reply({ id: "r2", hidden: true })]} viewer={admin} />);
    expect(html).toContain("Ocultar respuesta");
    expect(html).toContain("Mostrar respuesta");

    for (const viewer of [null, own, other]) {
      const other_html = renderToStaticMarkup(<ReplyList replies={[reply()]} viewer={viewer} />);
      expect(other_html).not.toContain("Ocultar respuesta");
    }
  });
});
