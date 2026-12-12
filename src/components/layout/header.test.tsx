import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";

// La sesión y el selector de tema se reemplazan: la prueba mira solo los enlaces.
vi.mock("@/components/auth/auth-button", () => ({ AuthButton: () => <span>sesión</span> }));
vi.mock("./theme-toggle", () => ({ ThemeToggle: () => <button type="button">tema</button> }));
vi.mock("next/link", () => ({
  default: ({ href, children, ...rest }: { href: string; children: React.ReactNode }) => (
    <a href={href} {...rest}>
      {children}
    </a>
  ),
}));

import { Header } from "./header";

describe("Header", () => {
  it("mantiene el logo, el enlace a los juegos, el selector de tema y la sesión", () => {
    const html = renderToStaticMarkup(<Header />);

    expect(html).toContain('href="/"');
    expect(html).toContain("Modern RPG");
    expect(html).toContain('href="/juegos"');
    expect(html).toContain("tema");
    expect(html).toContain("sesión");
  });

  it("ofrece «Comunidad», que lleva a las discusiones, dentro de la navegación principal", () => {
    const html = renderToStaticMarkup(<Header />);

    expect(html).toContain('aria-label="Principal"');
    expect(html).toMatch(/<a href="\/discusiones"[^>]*>Comunidad<\/a>/);
  });

  it("ofrece «Trivia», que lleva a la portada de la trivia, dentro de la navegación principal", () => {
    const html = renderToStaticMarkup(<Header />);

    expect(html).toMatch(/<a href="\/trivia"[^>]*>Trivia<\/a>/);
  });
});
