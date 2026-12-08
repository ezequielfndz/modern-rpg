import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { ThreadList } from "./thread-list";
import type { ThreadSummary } from "@/lib/threads/types";

// Enlace simple: así la prueba no depende del enrutador de Next.
vi.mock("next/link", () => ({
  default: ({ href, children, ...rest }: { href: string; children: React.ReactNode }) => (
    <a href={href} {...rest}>
      {children}
    </a>
  ),
}));


const t = (id: string): ThreadSummary => ({
  id,
  kind: "discusion",
  category: "general",
  status: null,
  title: `Hilo ${id}`,
  spoiler: false,
  closed: false,
  hidden: false,
  created_at: "2026-12-05T12:00:00Z",
  last_activity_at: "2026-12-06T12:00:00Z",
  author: { username: "ana", display_name: "Ana" },
  game: null,
  reply_count: 0,
});

describe("ThreadList", () => {
  it("sin hilos muestra el mensaje que le pasan", () => {
    const html = renderToStaticMarkup(
      <ThreadList threads={[]} hasMore={false} page={1} basePath="/discusiones" filters={{}} emptyMessage="Todavía no hay discusiones." />,
    );

    expect(html).toContain("Todavía no hay discusiones.");
    expect(html).not.toContain("<nav");
  });

  it("muestra cada hilo en una lista", () => {
    const html = renderToStaticMarkup(
      <ThreadList threads={[t("a"), t("b")]} hasMore={false} page={1} basePath="/discusiones" filters={{}} emptyMessage="x" />,
    );

    expect(html).toContain("Hilo a");
    expect(html).toContain("Hilo b");
    expect(html.match(/<li/g)?.length).toBe(2);
    expect(html).not.toContain("<nav");
  });

  it("ofrece la página siguiente si hay más, conservando los filtros", () => {
    const html = renderToStaticMarkup(
      <ThreadList threads={[t("a")]} hasMore={true} page={1} basePath="/discusiones" filters={{ category: "guia" }} emptyMessage="x" />,
    );

    expect(html).toContain('aria-label="Paginación"');
    expect(html).toContain('href="/discusiones?categoria=guia&amp;pagina=2"');
    expect(html).not.toContain("Anteriores");
  });

  it("en una página intermedia ofrece anterior y siguiente; la anterior de la 2 vuelve a la lista pelada", () => {
    const html = renderToStaticMarkup(
      <ThreadList threads={[t("a")]} hasMore={true} page={3} basePath="/discusiones" filters={{}} emptyMessage="x" />,
    );
    expect(html).toContain('href="/discusiones?pagina=2"');
    expect(html).toContain('href="/discusiones?pagina=4"');

    const second = renderToStaticMarkup(
      <ThreadList threads={[t("a")]} hasMore={false} page={2} basePath="/discusiones" filters={{}} emptyMessage="x" />,
    );
    expect(second).toContain('href="/discusiones"');
    expect(second).not.toContain("Siguientes");
  });

  it("pide un pie por cada hilo cuando le pasan renderFooter", () => {
    const html = renderToStaticMarkup(
      <ThreadList
        threads={[t("a"), t("b")]}
        hasMore={false}
        page={1}
        basePath="/sugerencias"
        filters={{}}
        emptyMessage="x"
        renderFooter={(thread) => <em>pie de {thread.id}</em>}
      />,
    );

    expect(html).toContain("<em>pie de a</em>");
    expect(html).toContain("<em>pie de b</em>");
  });

  it("sin renderFooter no hay pies", () => {
    const html = renderToStaticMarkup(
      <ThreadList threads={[t("a")]} hasMore={false} page={1} basePath="/sugerencias" filters={{}} emptyMessage="x" />,
    );

    expect(html).not.toContain("<em>");
  });
});
