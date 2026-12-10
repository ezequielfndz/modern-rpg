import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";

vi.mock("@/lib/supabase/client", () => ({
  createClient: () => ({ auth: { signUp: vi.fn(), resend: vi.fn() } }),
}));
vi.mock("next/link", () => ({
  default: ({ href, children, ...rest }: { href: string; children: React.ReactNode }) => (
    <a href={href} {...rest}>
      {children}
    </a>
  ),
}));

import { RegisterForm } from "./register-form";

describe("RegisterForm", () => {
  it("pide nombre (opcional), email, contraseña y aceptar los términos", () => {
    const html = renderToStaticMarkup(<RegisterForm next="/" />);

    expect(html).toContain("Nombre");
    expect(html).toContain("(opcional)");
    expect(html).toContain("Email");
    expect(html).toContain("Contraseña");
    expect(html).toContain('type="checkbox"');
    expect(html).toContain("Acepto los términos");
    expect(html).toContain("Crear cuenta");
  });

  it("enlaza a los términos y a las reglas", () => {
    const html = renderToStaticMarkup(<RegisterForm next="/" />);

    expect(html).toContain('href="/terminos"');
    expect(html).toContain('href="/reglas"');
  });

  it("avisa el mínimo de la contraseña y respeta el máximo del nombre", () => {
    const html = renderToStaticMarkup(<RegisterForm next="/" />);

    expect(html).toContain("Mínimo 8 caracteres");
    expect(html).toContain('maxLength="40"');
    expect(html).toContain('maxLength="72"');
  });

  it("ayuda a los gestores de contraseñas y usa nuestros mensajes de validación", () => {
    const html = renderToStaticMarkup(<RegisterForm next="/" />);

    expect(html).toContain('autoComplete="new-password"');
    expect(html).toContain('autoComplete="email"');
    expect(html).toContain("noValidate");
  });

  it("ofrece volver a ingresar, conservando a dónde volver", () => {
    expect(renderToStaticMarkup(<RegisterForm next="/" />)).toContain('href="/login"');
    expect(renderToStaticMarkup(<RegisterForm next="/perfil" />)).toContain('href="/login?next=%2Fperfil"');
  });
});
