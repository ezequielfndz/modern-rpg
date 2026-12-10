import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";

vi.mock("@/lib/supabase/client", () => ({
  createClient: () => ({ auth: { resetPasswordForEmail: vi.fn() } }),
}));
vi.mock("next/link", () => ({
  default: ({ href, children, ...rest }: { href: string; children: React.ReactNode }) => (
    <a href={href} {...rest}>
      {children}
    </a>
  ),
}));

import { RecoverForm } from "./recover-form";

describe("RecoverForm", () => {
  it("pide el email y tiene el botón de enviar el enlace", () => {
    const html = renderToStaticMarkup(<RecoverForm />);

    expect(html).toContain("Email");
    expect(html).toContain('type="email"');
    expect(html).toContain('autoComplete="email"');
    expect(html).toContain("Enviar enlace");
    expect(html).toContain("noValidate");
  });

  it("permite volver a iniciar sesión", () => {
    const html = renderToStaticMarkup(<RecoverForm />);

    expect(html).toContain('href="/login"');
    expect(html).toContain("Volver a iniciar sesión");
  });
});
