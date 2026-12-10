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

  it("explica los datos del registro con email y que la contraseña se guarda cifrada", () => {
    const datos = html.slice(html.indexOf("Qué datos guardamos"), html.indexOf("Para qué los usamos"));

    expect(datos).toMatch(/email y una contraseña/i);
    expect(datos).toMatch(/contraseña, que se guarda cifrada/i);
    expect(datos).toMatch(/ni nosotros ni nadie del sitio puede leerla/i);
    expect(datos).toMatch(/fecha en que aceptaste los términos/i);
  });

  it("dice que usa el email solo para los mails de confirmación y recuperación", () => {
    const uso = html.slice(html.indexOf("Para qué los usamos"), html.indexOf("Con quién los compartimos"));

    expect(uso).toMatch(/mails de confirmación[^.]*recuperación de contraseña/i);
    expect(uso).toMatch(/No te enviamos otros mails/i);
  });

  it("nombra al servicio que envía los mails entre quienes reciben datos", () => {
    const compartimos = html.slice(html.indexOf("Con quién los compartimos"), html.indexOf("Tus derechos"));

    expect(compartimos).toMatch(/Brevo/);
    expect(compartimos).toMatch(/envío de los mails/i);
  });

  it("recuerda que se puede recuperar la contraseña", () => {
    expect(html).toMatch(/Si olvidás tu contraseña/i);
  });

  it("tiene la fecha de actualización nueva y conserva los apartados", () => {
    expect(html).toContain("9 de diciembre de 2026");
    for (const title of ["Qué datos guardamos", "Para qué los usamos", "Con quién los compartimos", "Tus derechos", "Datos de Google"]) {
      expect(html).toContain(`>${title}</h2>`);
    }
  });
});
