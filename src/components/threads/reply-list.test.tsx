import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { ReplyList } from "./reply-list";
import type { Reply } from "@/lib/threads/types";

// Enlace simple: así la prueba no depende del enrutador de Next.
vi.mock("next/link", () => ({
  default: ({ href, children, ...rest }: { href: string; children: React.ReactNode }) => (
    <a href={href} {...rest}>
      {children}
    </a>
  ),
}));


const r = (over: Partial<Reply> = {}): Reply => ({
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

describe("ReplyList", () => {
  it("sin respuestas lo dice", () => {
    expect(renderToStaticMarkup(<ReplyList replies={[]} />)).toContain("Todavía no hay respuestas");
  });

  it("muestra autor con enlace, fecha y texto de cada respuesta", () => {
    const html = renderToStaticMarkup(<ReplyList replies={[r()]} />);

    expect(html).toContain('href="/u/beto"');
    expect(html).toContain("beto");
    expect(html).toContain("6 de diciembre de 2026");
    expect(html).toContain("Una respuesta.");
  });

  it("el texto con spoilers queda tapado hasta que se pide", () => {
    const html = renderToStaticMarkup(<ReplyList replies={[r({ spoiler: true, body: "Muere al final" })]} />);

    expect(html).toContain("Mostrar spoilers");
    expect(html).not.toContain("Muere al final");
  });

  it("las respuestas ocultas llevan una marca (solo el administrador las recibe)", () => {
    const html = renderToStaticMarkup(<ReplyList replies={[r({ hidden: true })]} />);

    expect(html).toContain("Oculta por moderación");
  });

  it("el texto se muestra como texto, sin crear elementos", () => {
    const html = renderToStaticMarkup(<ReplyList replies={[r({ body: "<script>alert(1)</script>" })]} />);

    expect(html).not.toContain("<script");
  });

  it("sin autor visible dice Anónimo", () => {
    expect(renderToStaticMarkup(<ReplyList replies={[r({ author: null })]} />)).toContain("Anónimo");
  });
});
