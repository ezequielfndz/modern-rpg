import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, describe, expect, it, vi } from "vitest";

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: vi.fn(), refresh: vi.fn() }),
  notFound: () => {
    throw new Error("NEXT_NOT_FOUND");
  },
}));
vi.mock("@/lib/supabase/client", () => ({
  createClient: () => ({ auth: { signUp: vi.fn(), resend: vi.fn(), resetPasswordForEmail: vi.fn(), updateUser: vi.fn(), getUser: vi.fn() } }),
}));
vi.mock("next/link", () => ({
  default: ({ href, children, ...rest }: { href: string; children: React.ReactNode }) => (
    <a href={href} {...rest}>
      {children}
    </a>
  ),
}));

import Page, { metadata } from "./page";

const original = process.env.NEXT_PUBLIC_EMAIL_LOGIN;
const props = { params: Promise.resolve({}), searchParams: Promise.resolve({}) } as unknown as Parameters<typeof Page>[0];

afterEach(() => {
  if (original === undefined) delete process.env.NEXT_PUBLIC_EMAIL_LOGIN;
  else process.env.NEXT_PUBLIC_EMAIL_LOGIN = original;
});

describe("página /registro", () => {
  it("tiene su título y no se indexa", () => {
    expect(metadata.title).toBe("Crear cuenta | Modern RPG");
    expect(metadata.robots).toEqual({ index: false });
  });

  it("con el ingreso por email apagado no existe (404)", () => {
    delete process.env.NEXT_PUBLIC_EMAIL_LOGIN;
    let thrown = "";
    try {
      Page(props);
    } catch (error) {
      thrown = String(error);
    }

    expect(thrown).toContain("NEXT_NOT_FOUND");
  });

  it("con el ingreso por email prendido muestra su título", () => {
    process.env.NEXT_PUBLIC_EMAIL_LOGIN = "1";

    const html = renderToStaticMarkup(<Page {...props} />);

    expect(html).toContain("<h1");
    expect(html).toContain("Crear cuenta");
  });
});
