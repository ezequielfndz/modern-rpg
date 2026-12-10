import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";

vi.mock("@/lib/supabase/client", () => ({
  createClient: () => ({ auth: { resend: vi.fn(), resetPasswordForEmail: vi.fn() } }),
}));
vi.mock("next/link", () => ({
  default: ({ href, children, ...rest }: { href: string; children: React.ReactNode }) => (
    <a href={href} {...rest}>
      {children}
    </a>
  ),
}));

import { CheckEmailNotice } from "./check-email-notice";

describe("CheckEmailNotice", () => {
  it("tras el registro pide revisar el correo, nombra el email y avisa del spam", () => {
    const html = renderToStaticMarkup(<CheckEmailNotice email="ana@example.com" kind="signup" next="/" />);

    expect(html).toContain("Revisá tu correo");
    expect(html).toContain("ana@example.com");
    expect(html).toContain("para confirmar tu cuenta");
    expect(html).toContain("spam");
    expect(html).toContain('role="status"');
  });

  it("no revela si el email ya tenía cuenta: ofrece ingresar o recuperar la contraseña", () => {
    const html = renderToStaticMarkup(<CheckEmailNotice email="ana@example.com" kind="signup" next="/" />);

    expect(html).toContain("Si ya tenías una cuenta");
    expect(html).toContain('href="/login"');
    expect(html).toContain('href="/recuperar"');
  });

  it("los enlaces conservan el destino", () => {
    const html = renderToStaticMarkup(<CheckEmailNotice email="ana@example.com" kind="signup" next="/perfil" />);

    expect(html).toContain('href="/login?next=%2Fperfil"');
  });

  it("incluye el botón de reenviar, todavía en espera", () => {
    const html = renderToStaticMarkup(<CheckEmailNotice email="ana@example.com" kind="signup" next="/" />);

    expect(html).toContain("Reenviar en 60 s");
  });

  it("en la recuperación dice «si hay una cuenta», sin confirmar que existe", () => {
    const html = renderToStaticMarkup(<CheckEmailNotice email="ana@example.com" kind="recovery" next="/" />);

    expect(html).toContain("Revisá tu correo");
    expect(html).toContain("Si hay una cuenta con");
    expect(html).toContain("ana@example.com");
    expect(html).toContain("spam");
    expect(html).not.toContain("para confirmar tu cuenta");
  });
});
