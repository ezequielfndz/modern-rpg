import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";

vi.mock("next/navigation", () => ({ useRouter: () => ({ push: vi.fn(), refresh: vi.fn() }) }));
vi.mock("@/lib/supabase/client", () => ({
  createClient: () => ({ auth: { updateUser: vi.fn(), getUser: vi.fn() } }),
}));
vi.mock("next/link", () => ({
  default: ({ href, children, ...rest }: { href: string; children: React.ReactNode }) => (
    <a href={href} {...rest}>
      {children}
    </a>
  ),
}));

import { LinkExpiredNotice } from "./link-expired-notice";
import { ResetForm } from "./reset-form";

describe("ResetForm", () => {
  it("pide la contraseña nueva dos veces y tiene el botón de guardar", () => {
    const html = renderToStaticMarkup(<ResetForm />);

    expect(html).toContain("Contraseña nueva");
    expect(html).toContain("Repetí la contraseña");
    expect(html).toContain("Mínimo 8 caracteres");
    expect(html).toContain("Guardar contraseña");
    expect(html).toContain("noValidate");
  });

  it("ayuda a los gestores de contraseñas", () => {
    const html = renderToStaticMarkup(<ResetForm />);

    expect(html.match(/autoComplete="new-password"/g)).toHaveLength(2);
  });
});

describe("LinkExpiredNotice", () => {
  it("avisa que el enlace venció y ofrece pedir otro", () => {
    const html = renderToStaticMarkup(<LinkExpiredNotice />);

    expect(html).toContain("El enlace venció");
    expect(html).toContain('href="/recuperar"');
    expect(html).toContain("Pedir un enlace nuevo");
    expect(html).toContain('role="alert"');
  });
});
