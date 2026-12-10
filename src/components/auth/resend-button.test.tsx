import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";

vi.mock("@/lib/supabase/client", () => ({
  createClient: () => ({ auth: { resend: vi.fn(), resetPasswordForEmail: vi.fn() } }),
}));

import { ResendButton } from "./resend-button";

describe("ResendButton", () => {
  it("después de enviar un mail espera 60 segundos antes de dejar reenviar", () => {
    const html = renderToStaticMarkup(<ResendButton email="ana@example.com" kind="signup" />);

    expect(html).toContain("Reenviar en 60 s");
    expect(html).toMatch(/<button[^>]*disabled=""/);
    expect(html).toContain('type="button"');
  });

  it("con espera 0 está habilitado desde el principio", () => {
    const html = renderToStaticMarkup(<ResendButton email="ana@example.com" kind="signup" initialWait={0} />);

    expect(html).toContain("Reenviar el mail");
    expect(html).not.toMatch(/\sdisabled=""/);
  });

  it("sirve también para la recuperación", () => {
    const html = renderToStaticMarkup(<ResendButton email="ana@example.com" kind="recovery" initialWait={0} />);

    expect(html).toContain("Reenviar el mail");
  });

  it("anuncia los resultados a quien usa lector de pantalla", () => {
    const html = renderToStaticMarkup(<ResendButton email="ana@example.com" kind="signup" />);

    expect(html).toContain('aria-live="polite"');
  });
});
