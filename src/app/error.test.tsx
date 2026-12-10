import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";

vi.mock("next/link", () => ({
  default: ({ href, children, ...rest }: { href: string; children: React.ReactNode }) => (
    <a href={href} {...rest}>
      {children}
    </a>
  ),
}));

import ErrorPage from "./error";

describe("Página de error", () => {
  const html = renderToStaticMarkup(<ErrorPage error={new Error("detalle interno")} reset={() => {}} />);

  it("avisa en castellano y ofrece reintentar", () => {
    expect(html).toContain("Algo salió mal");
    expect(html).toContain("Reintentar");
  });

  it("ofrece volver al inicio", () => {
    expect(html).toMatch(/<a [^>]*href="\/"/);
  });

  it("no muestra el detalle técnico del error", () => {
    expect(html).not.toContain("detalle interno");
  });
});
