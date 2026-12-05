import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, describe, expect, it, vi } from "vitest";

vi.mock("@/lib/supabase/client", () => ({ createClient: () => ({ auth: { signInWithOAuth: vi.fn() } }) }));

import { LoginButtons } from "./login-buttons";

const original = process.env.NEXT_PUBLIC_GOOGLE_LOGIN;

afterEach(() => {
  if (original === undefined) delete process.env.NEXT_PUBLIC_GOOGLE_LOGIN;
  else process.env.NEXT_PUBLIC_GOOGLE_LOGIN = original;
});

describe("LoginButtons", () => {
  it("por defecto ofrece solo GitHub", () => {
    delete process.env.NEXT_PUBLIC_GOOGLE_LOGIN;

    const html = renderToStaticMarkup(<LoginButtons />);

    expect(html).toContain("Continuar con GitHub");
    expect(html).not.toContain("Continuar con Google");
  });

  it("con NEXT_PUBLIC_GOOGLE_LOGIN=1 suma Google, antes que GitHub", () => {
    process.env.NEXT_PUBLIC_GOOGLE_LOGIN = "1";

    const html = renderToStaticMarkup(<LoginButtons />);

    expect(html).toContain("Continuar con Google");
    expect(html).toContain("Continuar con GitHub");
    expect(html.indexOf("Google")).toBeLessThan(html.indexOf("GitHub"));
  });

  it("cualquier otro valor deja a Google apagado", () => {
    process.env.NEXT_PUBLIC_GOOGLE_LOGIN = "0";

    expect(renderToStaticMarkup(<LoginButtons />)).not.toContain("Continuar con Google");
  });
});
