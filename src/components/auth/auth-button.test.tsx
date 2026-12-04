import { renderToStaticMarkup } from "react-dom/server";
import { beforeEach, describe, expect, it, vi } from "vitest";

const getCurrentUser = vi.fn();
vi.mock("@/lib/auth/session", () => ({ getCurrentUser: () => getCurrentUser() }));
vi.mock("@/lib/auth/actions", () => ({ signOut: vi.fn() }));
vi.mock("next/link", () => ({
  default: ({ href, children, ...rest }: { href: string; children: React.ReactNode }) => (
    <a href={href} {...rest}>
      {children}
    </a>
  ),
}));

import { AuthButton } from "./auth-button";

beforeEach(() => vi.clearAllMocks());

describe("AuthButton", () => {
  it("sin sesión ofrece iniciar sesión", async () => {
    getCurrentUser.mockResolvedValue(null);

    const html = renderToStaticMarkup(await AuthButton());

    expect(html).toContain("Iniciar sesión");
    expect(html).not.toContain("Mi perfil");
  });

  it("'Mi perfil' lleva a tu perfil público, no a la edición", async () => {
    getCurrentUser.mockResolvedValue({ id: "u1", email: "a@b.c", role: "user" });

    const html = renderToStaticMarkup(await AuthButton());

    expect(html).toContain('href="/mi-perfil"');
    expect(html).not.toContain('href="/perfil"');
  });

  it("muestra Mis aportes y Cerrar sesión, y el Panel solo a admins", async () => {
    getCurrentUser.mockResolvedValue({ id: "u1", email: "a@b.c", role: "user" });
    const user = renderToStaticMarkup(await AuthButton());
    expect(user).toContain('href="/aportes"');
    expect(user).toContain("Cerrar sesión");
    expect(user).not.toContain("Panel");

    getCurrentUser.mockResolvedValue({ id: "a1", email: "a@b.c", role: "admin" });
    const admin = renderToStaticMarkup(await AuthButton());
    expect(admin).toContain('href="/admin/juegos"');
  });

  it("los enlaces pueden pasar a otra línea en pantallas chicas", async () => {
    getCurrentUser.mockResolvedValue({ id: "a1", email: "a@b.c", role: "admin" });

    const html = renderToStaticMarkup(await AuthButton());

    expect(html).toContain("flex-wrap");
  });
});
