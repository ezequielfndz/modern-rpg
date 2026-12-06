import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";

vi.mock("@/lib/badges/actions", () => ({ saveCosmetics: vi.fn() }));

import { CosmeticsForm } from "./cosmetics-form";
import type { Badge } from "@/lib/badges/types";

const catalog: Badge[] = [
  { slug: "primera_resena", name: "Primera reseña", description: "d", background: "brasas", sort: 1, manual: false },
  { slug: "pionero", name: "Pionero", description: "d", background: "pergamino_dorado", sort: 7, manual: false },
  { slug: "beta_tester", name: "Beta tester", description: "d", background: "plano", sort: 8, manual: true },
];

const none = { featured_badge: null, background: "pergamino" };

describe("CosmeticsForm", () => {
  it("tiene un selector de insignia destacada y uno de fondo, con etiqueta", () => {
    const html = renderToStaticMarkup(<CosmeticsForm catalog={catalog} earned={["pionero"]} current={none} />);

    expect(html).toContain("Insignia destacada");
    expect(html).toContain("Fondo del perfil");
    expect(html.match(/<select/g)?.length).toBe(2);
    expect(html).toContain('for="cosmetics-badge"');
    expect(html).toContain('id="cosmetics-badge"');
    expect(html).toContain('for="cosmetics-background"');
    expect(html).toContain('id="cosmetics-background"');
  });

  it("solo ofrece para destacar las insignias ganadas, más la opción automática", () => {
    const html = renderToStaticMarkup(<CosmeticsForm catalog={catalog} earned={["pionero"]} current={none} />);
    const select = /<select id="cosmetics-badge"[\s\S]*?<\/select>/.exec(html)?.[0] ?? "";

    expect(select).toContain("Automática");
    expect(select).toContain(">Pionero<");
    expect(select).not.toContain("Primera reseña");
    expect(select).not.toContain("Beta tester");
  });

  it("sin insignias ganadas deshabilita el selector y lo explica", () => {
    const html = renderToStaticMarkup(<CosmeticsForm catalog={catalog} earned={[]} current={none} />);
    const select = /<select id="cosmetics-badge"[\s\S]*?<\/select>/.exec(html)?.[0] ?? "";

    expect(select).toContain("disabled");
    expect(html).toContain("Todavía no ganaste ninguna insignia");
  });

  it("los fondos de insignias que no ganaste aparecen bloqueados y dicen cuál falta", () => {
    const html = renderToStaticMarkup(<CosmeticsForm catalog={catalog} earned={["pionero"]} current={none} />);
    const select = /<select id="cosmetics-background"[\s\S]*?<\/select>/.exec(html)?.[0] ?? "";

    expect(select).toMatch(/<option value="brasas" disabled="">[^<]*Primera reseña/);
    expect(select).toMatch(/<option value="plano" disabled="">[^<]*Beta tester/);
    expect(select).toMatch(/<option value="pergamino_dorado"( selected="")?>Pergamino dorado<\/option>/);
    expect(select).not.toMatch(/<option value="pergamino" disabled/);
  });

  it("el fondo estándar y los fondos de la lista que no desbloquea ninguna insignia están siempre libres", () => {
    const html = renderToStaticMarkup(<CosmeticsForm catalog={[]} earned={[]} current={none} />);

    expect(html).toMatch(/<option value="pergamino" selected="">Pergamino<\/option>/);
  });

  it("deja marcadas las elecciones actuales", () => {
    const html = renderToStaticMarkup(
      <CosmeticsForm catalog={catalog} earned={["pionero"]} current={{ featured_badge: "pionero", background: "pergamino_dorado" }} />,
    );

    expect(html).toMatch(/<option value="pionero" selected="">Pionero<\/option>/);
    expect(html).toMatch(/<option value="pergamino_dorado" selected="">Pergamino dorado<\/option>/);
  });

  it("muestra una vista previa del fondo elegido", () => {
    const html = renderToStaticMarkup(
      <CosmeticsForm catalog={catalog} earned={["pionero"]} current={{ featured_badge: null, background: "pergamino_dorado" }} />,
    );

    expect(html).toContain('data-testid="background-preview"');
    expect(html).toContain("background-image");
  });
});
