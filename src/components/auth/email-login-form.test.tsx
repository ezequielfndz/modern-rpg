import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";

vi.mock("next/navigation", () => ({ useRouter: () => ({ push: vi.fn(), refresh: vi.fn() }) }));
vi.mock("@/lib/supabase/client", () => ({
  createClient: () => ({ auth: { signInWithPassword: vi.fn(), resend: vi.fn() } }),
}));
vi.mock("next/link", () => ({
  default: ({ href, children, ...rest }: { href: string; children: React.ReactNode }) => (
    <a href={href} {...rest}>
      {children}
    </a>
  ),
}));

import { EmailLoginForm } from "./email-login-form";

describe("EmailLoginForm", () => {
  it("tiene email y contraseña con etiqueta, y el botón Entrar", () => {
    const html = renderToStaticMarkup(<EmailLoginForm next="/" />);

    expect(html).toContain("Email");
    expect(html).toContain("Contraseña");
    expect(html).toContain('type="email"');
    expect(html).toContain('type="password"');
    expect(html).toContain("Entrar");
  });

  it("ayuda a los gestores de contraseñas", () => {
    const html = renderToStaticMarkup(<EmailLoginForm next="/" />);

    expect(html).toContain('autoComplete="email"');
    expect(html).toContain('autoComplete="current-password"');
  });

  it("deja la validación a nuestros mensajes, no a los del navegador", () => {
    expect(renderToStaticMarkup(<EmailLoginForm next="/" />)).toContain("noValidate");
  });

  it("enlaza a recuperar la contraseña y a registrarse", () => {
    const html = renderToStaticMarkup(<EmailLoginForm next="/" />);

    expect(html).toContain('href="/recuperar"');
    expect(html).toContain("Olvidé mi contraseña");
    expect(html).toContain('href="/registro"');
    expect(html).toContain("Registrate");
  });

  it("el enlace de registro conserva a dónde volver", () => {
    expect(renderToStaticMarkup(<EmailLoginForm next="/perfil" />)).toContain('href="/registro?next=%2Fperfil"');
  });
});
