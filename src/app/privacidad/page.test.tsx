import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";

vi.mock("@/components/decor/arcane-backdrop", () => ({ ArcaneBackdrop: () => null }));
vi.mock("next/link", () => ({
  default: ({ href, children, ...rest }: { href: string; children: React.ReactNode }) => (
    <a href={href} {...rest}>
      {children}
    </a>
  ),
}));

import PrivacyPage from "./page";

describe("Política de privacidad", () => {
  const html = renderToStaticMarkup(<PrivacyPage />);

  it("dice que guarda las discusiones, sugerencias y respuestas y que son públicas", () => {
    expect(html).toMatch(/discusiones, sugerencias y respuestas/i);
    expect(html).toMatch(/Son públicos[^.]*discusiones/i);
  });

  it("dice que al borrarse la cuenta se borra también lo que publicó", () => {
    expect(html).toMatch(/se borran también tus reseñas, discusiones, sugerencias y respuestas/i);
  });

  it("tiene la fecha de actualización nueva y conserva los apartados", () => {
    expect(html).toContain("8 de diciembre de 2026");
    for (const title of ["Qué datos guardamos", "Para qué los usamos", "Con quién los compartimos", "Tus derechos", "Datos de Google"]) {
      expect(html).toContain(`>${title}</h2>`);
    }
  });
});
