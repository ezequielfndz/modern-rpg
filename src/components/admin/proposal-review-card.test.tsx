import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";

vi.mock("next/navigation", () => ({ useRouter: () => ({ refresh: vi.fn(), push: vi.fn() }) }));
vi.mock("@/lib/proposals/moderation", () => ({ approveProposal: vi.fn(), rejectProposal: vi.fn() }));
vi.mock("next/link", () => ({
  default: ({ href, children, ...rest }: { href: string; children: React.ReactNode }) => (
    <a href={href} {...rest}>
      {children}
    </a>
  ),
}));
vi.mock("next/image", () => ({
  default: (props: { src: string; alt: string }) => (
    // eslint-disable-next-line @next/next/no-img-element
    <img src={props.src} alt={props.alt} />
  ),
}));

import { ProposalReviewCard } from "./proposal-review-card";

const proposal = {
  id: "g1",
  slug: "disco-elysium",
  title: "Disco Elysium",
  studio: "ZA/UM",
  release_year: 2019,
  platforms: ["PC", "PS5"],
  genres: ["RPG"],
  cover_path: "users/u1/a.png",
  status: "pending" as const,
  rejection_reason: null,
  proposed_at: "2026-12-01T10:00:00Z",
  proposer: { username: "ezequiel", display_name: "Eze" },
};

describe("ProposalReviewCard", () => {
  it("muestra los datos de la ficha y quién la propuso", () => {
    const html = renderToStaticMarkup(<ProposalReviewCard proposal={proposal} coverSrc={null} />);

    expect(html).toContain("Disco Elysium");
    expect(html).toContain("ZA/UM");
    expect(html).toContain("2019");
    expect(html).toContain("PC, PS5");
    expect(html).toContain("RPG");
    expect(html).toContain("Propuesto por");
    expect(html).toContain('href="/u/ezequiel"');
    expect(html).toContain("@ezequiel");
  });

  it("muestra la portada para poder revisarla, o avisa que no tiene", () => {
    const con = renderToStaticMarkup(<ProposalReviewCard proposal={proposal} coverSrc="https://x.test/c.png" />);
    const sin = renderToStaticMarkup(<ProposalReviewCard proposal={proposal} coverSrc={null} />);

    expect(con).toContain('src="https://x.test/c.png"');
    expect(sin).toContain("Sin portada");
  });

  it("ofrece Aprobar, Rechazar y editar la ficha", () => {
    const html = renderToStaticMarkup(<ProposalReviewCard proposal={proposal} coverSrc={null} />);

    expect(html).toContain("Aprobar");
    expect(html).toContain("Rechazar");
    expect(html).toContain('href="/admin/juegos/g1/editar"');
  });

  it("el motivo del rechazo no se muestra hasta pedir rechazar", () => {
    const html = renderToStaticMarkup(<ProposalReviewCard proposal={proposal} coverSrc={null} />);

    expect(html).not.toContain("Motivo del rechazo");
  });

  it("si quien propuso borró su cuenta, no rompe", () => {
    const html = renderToStaticMarkup(
      <ProposalReviewCard proposal={{ ...proposal, proposer: null }} coverSrc={null} />,
    );

    expect(html).toContain("Disco Elysium");
    expect(html).not.toContain("null");
  });

  it("muestra HTML del título como texto", () => {
    const html = renderToStaticMarkup(
      <ProposalReviewCard proposal={{ ...proposal, title: "<b>x</b>" }} coverSrc={null} />,
    );

    expect(html).not.toContain("<b>x</b>");
  });
});
