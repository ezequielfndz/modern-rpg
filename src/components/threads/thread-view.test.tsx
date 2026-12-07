import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { ThreadView } from "./thread-view";
import type { ThreadDetail } from "@/lib/threads/types";

// Enlace simple: así la prueba no depende del enrutador de Next.
vi.mock("next/link", () => ({
  default: ({ href, children, ...rest }: { href: string; children: React.ReactNode }) => (
    <a href={href} {...rest}>
      {children}
    </a>
  ),
}));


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
  game: { slug: "elden-ring", title: "Elden Ring" },
  reply_count: 2,
  ...over,
});

describe("ThreadView", () => {
  it("muestra el título como h1, el texto, el autor, el juego y la categoría", () => {
    const html = renderToStaticMarkup(<ThreadView thread={thread()} />);

    expect(html).toMatch(/<h1[^>]*>Guía de inicio<\/h1>/);
    expect(html).toContain("El texto del hilo.");
    expect(html).toContain('href="/u/ana"');
    expect(html).toContain('href="/juegos/elden-ring"');
    expect(html).toContain("Guías y consejos");
  });

  it("el enlace de vuelta lleva a la lista que corresponde", () => {
    expect(renderToStaticMarkup(<ThreadView thread={thread()} />)).toContain('href="/discusiones"');
    expect(renderToStaticMarkup(<ThreadView thread={thread({ kind: "sugerencia", category: null, status: "pendiente", game: null })} />)).toContain(
      'href="/sugerencias"',
    );
  });

  it("el título nunca se tapa, pero el texto con spoilers sí", () => {
    const html = renderToStaticMarkup(<ThreadView thread={thread({ spoiler: true, body: "Muere al final" })} />);

    expect(html).toMatch(/<h1[^>]*>Guía de inicio<\/h1>/);
    expect(html).toContain("Mostrar spoilers");
    expect(html).not.toContain("Muere al final");
  });

  it("avisa cuando el hilo está cerrado o es un hilo oculto que ve el administrador", () => {
    expect(renderToStaticMarkup(<ThreadView thread={thread({ closed: true })} />)).toContain("Este hilo está cerrado");
    expect(renderToStaticMarkup(<ThreadView thread={thread({ hidden: true })} />)).toContain("Oculto por moderación");
    expect(renderToStaticMarkup(<ThreadView thread={thread()} />)).not.toContain("Este hilo está cerrado");
  });

  it("una sugerencia muestra su estado", () => {
    const html = renderToStaticMarkup(<ThreadView thread={thread({ kind: "sugerencia", category: null, status: "hecha", game: null })} />);

    expect(html).toContain("Hecha");
  });

  it("el texto de la persona se muestra como texto", () => {
    const html = renderToStaticMarkup(<ThreadView thread={thread({ title: "<b>x</b>", body: "<script>alert(1)</script>" })} />);

    expect(html).not.toContain("<script");
    expect(html).not.toContain("<b>x");
  });
});
