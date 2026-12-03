import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";

vi.mock("next/link", () => ({
  default: ({ href, children, ...rest }: { href: string; children: React.ReactNode }) => (
    <a href={href} {...rest}>
      {children}
    </a>
  ),
}));

import { ProposalList } from "./proposal-list";

const base = {
  studio: "Estudio",
  release_year: 2020,
  platforms: ["PC"],
  genres: ["RPG"],
  cover_path: null,
  rejection_reason: null,
  proposed_at: "2026-12-01T10:00:00Z",
};

const pending = { ...base, id: "p1", slug: "pendiente", title: "Juego pendiente", status: "pending" as const };
const published = { ...base, id: "p2", slug: "publicado", title: "Juego publicado", status: "published" as const };
const rejected = {
  ...base,
  id: "p3",
  slug: "rechazado",
  title: "Juego rechazado",
  status: "rejected" as const,
  rejection_reason: "La portada no cumple las reglas.",
};

describe("ProposalList", () => {
  it("sin propuestas invita a hacer la primera", () => {
    const html = renderToStaticMarkup(<ProposalList proposals={[]} />);

    expect(html).toContain("Todavía no propusiste ningún juego");
    expect(html).toContain('href="/aportes/nuevo"');
  });

  it("muestra el estado de cada propuesta", () => {
    const html = renderToStaticMarkup(<ProposalList proposals={[pending, published, rejected]} />);

    expect(html).toContain("En revisión");
    expect(html).toContain("Publicado");
    expect(html).toContain("Rechazado");
  });

  it("una propuesta rechazada muestra el motivo y permite corregirla", () => {
    const html = renderToStaticMarkup(<ProposalList proposals={[rejected]} />);

    expect(html).toContain("La portada no cumple las reglas.");
    expect(html).toContain('href="/aportes/p3/editar"');
    expect(html).toContain("Corregir y reenviar");
  });

  it("una pendiente se puede editar; una publicada no, pero enlaza al juego", () => {
    const html = renderToStaticMarkup(<ProposalList proposals={[pending, published]} />);

    expect(html).toContain('href="/aportes/p1/editar"');
    expect(html).not.toContain('href="/aportes/p2/editar"');
    expect(html).toContain('href="/juegos/publicado"');
  });

  it("no muestra motivos en propuestas que no están rechazadas", () => {
    const html = renderToStaticMarkup(<ProposalList proposals={[pending]} />);

    expect(html).not.toContain("Motivo");
  });

  it("muestra HTML del título y del motivo como texto", () => {
    const html = renderToStaticMarkup(
      <ProposalList
        proposals={[{ ...rejected, title: "<b>Hola</b>", rejection_reason: "<script>x</script> mal" }]}
      />,
    );

    expect(html).not.toContain("<b>Hola</b>");
    expect(html).not.toContain("<script>");
    expect(html).toContain("&lt;b&gt;Hola&lt;/b&gt;");
  });
});
