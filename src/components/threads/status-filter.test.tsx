import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { StatusFilter } from "./status-filter";

// Enlace simple: así la prueba no depende del enrutador de Next.
vi.mock("next/link", () => ({
  default: ({ href, children, ...rest }: { href: string; children: React.ReactNode }) => (
    <a href={href} {...rest}>
      {children}
    </a>
  ),
}));

describe("StatusFilter", () => {
  it("ofrece Todas y cada estado como enlace", () => {
    const html = renderToStaticMarkup(<StatusFilter basePath="/sugerencias" status={undefined} />);

    expect(html).toContain('aria-label="Estados"');
    expect(html).toContain("Todas");
    expect(html).toContain('href="/sugerencias?estado=pendiente"');
    expect(html).toContain('href="/sugerencias?estado=en_estudio"');
    expect(html).toContain('href="/sugerencias?estado=hecha"');
    expect(html).toContain('href="/sugerencias?estado=descartada"');
    expect(html).toContain("En estudio");
  });

  it("marca el estado activo con aria-current y no los demás", () => {
    const html = renderToStaticMarkup(<StatusFilter basePath="/sugerencias" status="hecha" />);

    expect(html.match(/aria-current="page"/g)?.length).toBe(1);
    expect(html).toMatch(/aria-current="page"[^>]*>Hecha</);
  });

  it("sin estado activo marca Todas, que lleva a la lista sin filtro", () => {
    const html = renderToStaticMarkup(<StatusFilter basePath="/sugerencias" status={undefined} />);

    expect(html).toMatch(/aria-current="page"[^>]*>Todas</);
    expect(html).toContain('href="/sugerencias"');
  });
});
