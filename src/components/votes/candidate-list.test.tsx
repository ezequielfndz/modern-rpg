import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";

vi.mock("next/navigation", () => ({ useRouter: () => ({ refresh: vi.fn() }) }));
vi.mock("@/lib/votes/actions", () => ({ castVote: vi.fn() }));
vi.mock("next/link", () => ({
  default: ({ href, children, ...rest }: { href: string; children: React.ReactNode }) => (
    <a href={href} {...rest}>
      {children}
    </a>
  ),
}));

import { CandidateList } from "./candidate-list";
import type { Candidate } from "@/lib/votes/types";

function candidate(over: Partial<Candidate> = {}): Candidate {
  return {
    id: "r1",
    user_id: "u1",
    body: "Una reseña normal con suficiente texto.",
    rating: 8,
    created_at: "2026-12-02T15:00:00Z",
    author: { username: "ana" },
    game: { slug: "elden-ring", title: "Elden Ring" },
    ...over,
  };
}

const render = (list: Candidate[], currentUserId: string | null, myVoteId: string | null = null) =>
  renderToStaticMarkup(<CandidateList candidates={list} currentUserId={currentUserId} myVoteId={myVoteId} />);

describe("CandidateList", () => {
  it("sin reseñas esta semana invita a escribir una", () => {
    const html = render([], null);

    expect(html).toContain("Todavía no hay reseñas esta semana");
    expect(html).toContain('href="/juegos"');
  });

  it("muestra el juego, el autor y la puntuación como número", () => {
    const html = render([candidate()], "u2");

    expect(html).toContain('href="/juegos/elden-ring"');
    expect(html).toContain("Elden Ring");
    expect(html).toContain('href="/u/ana"');
    expect(html).toContain("@ana");
    expect(html).toMatch(/>8<span class="sr-only"> de 10<\/span>/);
  });

  it("no muestra conteo de votos mientras la semana está abierta", () => {
    const html = render([candidate()], "u2");

    expect(html).not.toMatch(/\d+ votos?/);
  });

  it("recorta las reseñas largas", () => {
    const html = render([candidate({ body: "palabra ".repeat(200) })], "u2");

    expect(html).toContain("…");
    expect(html.length).toBeLessThan(3000);
  });

  it("muestra el texto como texto, sin crear elementos", () => {
    const html = render([candidate({ body: '<script>alert(1)</script><img src=x onerror="alert(2)">' })], "u2");

    expect(html).not.toContain("<script");
    expect(html).not.toContain("<img");
    expect(html).toContain("&lt;script&gt;");
  });

  it("quien tiene sesión y no votó puede votar las reseñas de otras personas", () => {
    expect(render([candidate()], "u2")).toContain("Votar esta reseña");
  });

  it("la reseña propia está marcada y no se puede votar", () => {
    const html = render([candidate({ user_id: "u1" })], "u1");

    expect(html).toContain("Tu reseña");
    expect(html).not.toContain("Votar esta reseña");
  });

  it("la reseña que ya votaste dice 'Tu voto' y no ofrece votar otra vez", () => {
    const html = render([candidate({ id: "r1" }), candidate({ id: "r2", user_id: "u3" })], "u2", "r1");

    expect(html).toContain("Tu voto");
    expect(html).not.toContain("Votar esta reseña");
  });

  it("sin sesión invita a iniciar sesión y vuelve a /semana", () => {
    const html = render([candidate()], null);

    expect(html).toContain("Iniciá sesión para votar");
    expect(html).toContain('href="/login?next=%2Fsemana"');
    expect(html).not.toContain("Votar esta reseña");
  });
});
