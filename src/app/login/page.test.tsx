import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, describe, expect, it, vi } from "vitest";

vi.mock("next/navigation", () => ({ useRouter: () => ({ push: vi.fn(), refresh: vi.fn() }) }));
vi.mock("@/lib/supabase/client", () => ({
  createClient: () => ({ auth: { signInWithOAuth: vi.fn(), signInWithPassword: vi.fn(), resend: vi.fn() } }),
}));
vi.mock("next/link", () => ({
  default: ({ href, children, ...rest }: { href: string; children: React.ReactNode }) => (
    <a href={href} {...rest}>
      {children}
    </a>
  ),
}));

import LoginPage from "./page";

const original = process.env.NEXT_PUBLIC_EMAIL_LOGIN;
const props = { params: Promise.resolve({}), searchParams: Promise.resolve({}) } as unknown as Parameters<typeof LoginPage>[0];

afterEach(() => {
  if (original === undefined) delete process.env.NEXT_PUBLIC_EMAIL_LOGIN;
  else process.env.NEXT_PUBLIC_EMAIL_LOGIN = original;
});

describe("página /login", () => {
  it("siempre tiene el título y los botones de GitHub", () => {
    delete process.env.NEXT_PUBLIC_EMAIL_LOGIN;

    const html = renderToStaticMarkup(<LoginPage {...props} />);

    expect(html).toContain("Iniciar sesión");
    expect(html).toContain("Continuar con GitHub");
  });

  it("con el ingreso por email apagado no muestra nada del formulario", () => {
    delete process.env.NEXT_PUBLIC_EMAIL_LOGIN;

    expect(renderToStaticMarkup(<LoginPage {...props} />)).not.toContain("o con tu email");
  });

  it("con el ingreso por email prendido suma el separador bajo los botones de proveedores", () => {
    process.env.NEXT_PUBLIC_EMAIL_LOGIN = "1";

    const html = renderToStaticMarkup(<LoginPage {...props} />);

    expect(html).toContain("o con tu email");
    expect(html.indexOf("Continuar con GitHub")).toBeLessThan(html.indexOf("o con tu email"));
  });
});
