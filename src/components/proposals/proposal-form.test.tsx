import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";

vi.mock("next/navigation", () => ({ useRouter: () => ({ refresh: vi.fn(), push: vi.fn() }) }));
vi.mock("next/link", () => ({
  default: ({ href, children, ...rest }: { href: string; children: React.ReactNode }) => (
    <a href={href} {...rest}>
      {children}
    </a>
  ),
}));

import { ProposalForm } from "./proposal-form";

const action = vi.fn();

const proposal = {
  id: "g1",
  slug: "disco-elysium",
  title: "Disco Elysium",
  studio: "ZA/UM",
  release_year: 2019,
  platforms: ["PC", "PS5"],
  genres: ["RPG"],
  cover_path: null,
  status: "rejected" as const,
  rejection_reason: "La portada no cumple las reglas.",
  proposed_at: "2026-12-01T10:00:00Z",
};

describe("ProposalForm", () => {
  it("muestra los campos de la ficha, sin nota ni reseña", () => {
    const html = renderToStaticMarkup(<ProposalForm action={action} submitLabel="Enviar propuesta" />);

    for (const label of ["Título", "Estudio", "Año de lanzamiento", "Plataformas", "Géneros", "Portada"]) {
      expect(html).toContain(label);
    }
    expect(html).toContain("Enviar propuesta");
    expect(html).not.toContain('name="rating"');
    expect(html).not.toContain('name="review_body"');
  });

  it("tiene los mismos límites que la validación", () => {
    const html = renderToStaticMarkup(<ProposalForm action={action} submitLabel="Enviar" />);

    expect(html).toContain('maxLength="120"');
    expect(html).toContain('min="1980"');
    expect(html).toContain('max="2100"');
    expect(html).toContain('accept="image/jpeg,image/png,image/webp"');
  });

  it("pide confirmar los derechos de la portada y enlaza las reglas", () => {
    const html = renderToStaticMarkup(<ProposalForm action={action} submitLabel="Enviar" />);

    expect(html).toContain('name="rights_confirmed"');
    expect(html).toContain('type="checkbox"');
    expect(html).toContain('href="/reglas"');
  });

  it("al corregir muestra los datos actuales", () => {
    const html = renderToStaticMarkup(
      <ProposalForm action={action} submitLabel="Guardar" proposal={proposal} />,
    );

    expect(html).toContain('value="Disco Elysium"');
    expect(html).toContain('value="ZA/UM"');
    expect(html).toContain('value="2019"');
    expect(html).toContain('value="PC, PS5"');
    expect(html).not.toContain("null");
  });

  it("muestra la portada actual como vista previa", () => {
    const html = renderToStaticMarkup(
      <ProposalForm action={action} submitLabel="Guardar" proposal={proposal} coverUrl="https://x.test/c.png" />,
    );

    expect(html).toContain('src="https://x.test/c.png"');
  });
});
