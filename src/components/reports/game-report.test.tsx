import { renderToStaticMarkup } from "react-dom/server";
import { beforeEach, describe, expect, it, vi } from "vitest";

const getCurrentUser = vi.fn();
vi.mock("next/server", () => ({ connection: async () => {} }));
vi.mock("@/lib/auth/session", () => ({ getCurrentUser: () => getCurrentUser() }));
vi.mock("@/lib/reports/actions", () => ({ reportContent: vi.fn() }));
vi.mock("next/link", () => ({
  default: ({ href, children, ...rest }: { href: string; children: React.ReactNode }) => (
    <a href={href} {...rest}>
      {children}
    </a>
  ),
}));

import { GameReport } from "./game-report";

beforeEach(() => vi.clearAllMocks());

describe("GameReport", () => {
  it("con sesión muestra el botón para reportar el juego", async () => {
    getCurrentUser.mockResolvedValue({ id: "u1", email: "a@b.c", role: "user" });

    const html = renderToStaticMarkup(await GameReport({ gameId: "g1", slug: "chrono" }));

    expect(html).toContain("Reportar este juego");
  });

  it("sin sesión invita a iniciar sesión y vuelve a la ficha", async () => {
    getCurrentUser.mockResolvedValue(null);

    const html = renderToStaticMarkup(await GameReport({ gameId: "g1", slug: "chrono" }));

    expect(html).toContain("Iniciar sesión para reportar");
    expect(html).toContain("/login?next=%2Fjuegos%2Fchrono");
  });
});
