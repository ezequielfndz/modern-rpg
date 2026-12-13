import { describe, expect, it } from "vitest";
import { SITE_URL } from "@/lib/site";
import robots from "./robots";

function rule() {
  const rules = robots().rules;
  const first = Array.isArray(rules) ? rules[0] : rules;
  return first as { userAgent?: string; allow?: string | string[]; disallow?: string | string[] };
}

describe("robots", () => {
  it("deja pasar a todos los buscadores", () => {
    expect(rule().userAgent).toBe("*");
    expect(rule().allow).toBe("/");
  });

  it("indica dónde está el sitemap", () => {
    expect(robots().sitemap).toBe(`${SITE_URL}/sitemap.xml`);
  });

  it("no deja entrar al panel, al callback de acceso, a la cuenta propia ni a las partidas de la trivia", () => {
    const disallow = [rule().disallow ?? []].flat();

    for (const path of ["/admin", "/auth", "/perfil", "/mi-perfil", "/aportes", "/trivia/jugar", "/trivia/resultado"]) {
      expect(disallow).toContain(path);
    }
  });

  it("no bloquea lo que sí tiene que aparecer en los buscadores", () => {
    const disallow = [rule().disallow ?? []].flat();

    for (const path of ["/", "/juegos", "/semana", "/trivia", "/discusiones", "/u"]) {
      expect(disallow.some((blocked) => blocked === path || (blocked !== "/" && path.startsWith(`${blocked}/`)))).toBe(false);
    }
  });
});
