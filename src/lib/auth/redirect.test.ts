import { describe, expect, it } from "vitest";
import { confirmRedirect, withNext } from "./redirect";

describe("confirmRedirect", () => {
  it("arma la dirección de /auth/confirm con next, siempre con un query", () => {
    expect(confirmRedirect("http://localhost:3000", "/perfil")).toBe("http://localhost:3000/auth/confirm?next=%2Fperfil");
    expect(confirmRedirect("https://modern-rpg.vercel.app", "/")).toBe("https://modern-rpg.vercel.app/auth/confirm?next=%2F");
  });

  it("codifica los parámetros del next", () => {
    expect(confirmRedirect("http://localhost:3000", "/juegos?q=a&p=2")).toBe(
      "http://localhost:3000/auth/confirm?next=%2Fjuegos%3Fq%3Da%26p%3D2",
    );
  });

  it("un next hacia otro sitio vuelve al inicio", () => {
    expect(confirmRedirect("http://localhost:3000", "//evil.com")).toBe("http://localhost:3000/auth/confirm?next=%2F");
    expect(confirmRedirect("http://localhost:3000", "https://evil.com")).toBe("http://localhost:3000/auth/confirm?next=%2F");
  });
});

describe("withNext", () => {
  it("sin next o con el inicio, deja la ruta tal cual", () => {
    expect(withNext("/registro", "/")).toBe("/registro");
  });

  it("suma el next codificado", () => {
    expect(withNext("/registro", "/perfil")).toBe("/registro?next=%2Fperfil");
  });

  it("ignora un next peligroso", () => {
    expect(withNext("/registro", "//evil.com")).toBe("/registro");
  });
});
