import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { ThreadCard } from "./thread-card";
import type { ThreadSummary } from "@/lib/threads/types";

// Enlace simple: así la prueba no depende del enrutador de Next.
vi.mock("next/link", () => ({
  default: ({ href, children, ...rest }: { href: string; children: React.ReactNode }) => (
    <a href={href} {...rest}>
      {children}
    </a>
  ),
}));


const thread = (over: Partial<ThreadSummary> = {}): ThreadSummary => ({
  id: "t1",
  kind: "discusion",
  category: "guia",
  status: null,
  title: "Guía de inicio",
  spoiler: false,
  closed: false,
  hidden: false,
  created_at: "2026-12-05T12:00:00Z",
  last_activity_at: "2026-12-06T12:00:00Z",
  author: { username: "ana", display_name: "Ana" },
  game: { slug: "elden-ring", title: "Elden Ring" },
  reply_count: 3,
  ...over,
});

describe("ThreadCard", () => {
  it("el título enlaza al hilo y muestra categoría, autor, juego y respuestas", () => {
    const html = renderToStaticMarkup(<ThreadCard thread={thread()} />);

    expect(html).toContain('href="/discusiones/t1"');
    expect(html).toContain("Guía de inicio");
    expect(html).toContain("Guías y consejos");
    expect(html).toContain("Ana");
    expect(html).toContain('href="/u/ana"');
    expect(html).toContain('href="/juegos/elden-ring"');
    expect(html).toContain("Elden Ring");
    expect(html).toContain("3 respuestas");
  });

  it("sin respuestas lo dice", () => {
    expect(renderToStaticMarkup(<ThreadCard thread={thread({ reply_count: 0 })} />)).toContain("Sin respuestas");
  });

  it("marca los hilos cerrados, con spoilers y ocultos", () => {
    const html = renderToStaticMarkup(<ThreadCard thread={thread({ closed: true, spoiler: true, hidden: true })} />);

    expect(html).toContain("Cerrado");
    expect(html).toContain("Con spoilers");
    expect(html).toContain("Oculto");
  });

  it("no marca nada de eso en un hilo normal", () => {
    const html = renderToStaticMarkup(<ThreadCard thread={thread()} />);

    expect(html).not.toContain("Cerrado");
    expect(html).not.toContain("Con spoilers");
    expect(html).not.toContain("Oculto");
  });

  it("una sugerencia muestra su estado en texto en lugar de la categoría", () => {
    const html = renderToStaticMarkup(
      <ThreadCard thread={thread({ kind: "sugerencia", category: null, status: "en_estudio", game: null })} />,
    );

    expect(html).toContain("En estudio");
    expect(html).not.toContain("Guías y consejos");
  });

  it("sin autor visible no rompe y el texto de la persona se escapa", () => {
    const html = renderToStaticMarkup(<ThreadCard thread={thread({ author: null, title: "<script>alert(1)</script>" })} />);

    expect(html).toContain("Anónimo");
    expect(html).not.toContain("<script");
  });

  it("muestra el pie que le pasan (por ejemplo el control de estado) y sin pie no agrega nada", () => {
    const withFooter = renderToStaticMarkup(<ThreadCard thread={thread()} footer={<button>Cambiar</button>} />);
    expect(withFooter).toContain("<button>Cambiar</button>");

    expect(renderToStaticMarkup(<ThreadCard thread={thread()} />)).not.toContain("<button");
  });
});
