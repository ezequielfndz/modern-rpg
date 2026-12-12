import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";

vi.mock("next/link", () => ({
  default: ({ href, children, ...rest }: { href: string; children: React.ReactNode }) => (
    <a href={href} {...rest}>
      {children}
    </a>
  ),
}));
vi.mock("next/image", () => ({
  // eslint-disable-next-line @next/next/no-img-element
  default: ({ src, alt }: { src: string; alt: string }) => <img src={src} alt={alt} />,
}));

import type { TotalRankingRow, WeeklyRankingRow } from "@/lib/trivia/types";
import { RankingList } from "./ranking-list";

const weekly = (extra: Partial<WeeklyRankingRow> = {}): WeeklyRankingRow => ({
  place: 1,
  userId: "u2",
  username: "ana",
  displayName: "Ana Gómez",
  avatarUrl: null,
  score: 89,
  correctCount: 10,
  ...extra,
});

function render(rows: (WeeklyRankingRow | TotalRankingRow)[], currentUserId: string | null = null) {
  return renderToStaticMarkup(
    <RankingList
      title="Esta semana"
      headingId="ranking-semanal"
      note="La mejor partida."
      rows={rows}
      currentUserId={currentUserId}
      empty="Todavía nadie jugó."
    />,
  );
}

describe("RankingList", () => {
  it("sin filas muestra el aviso", () => {
    const html = render([]);
    expect(html).toContain("Todavía nadie jugó.");
    expect(html).not.toContain("<ol");
  });

  it("muestra puesto, nombre con enlace al perfil, puntos y aciertos", () => {
    const html = render([weekly()]);
    expect(html).toContain("Esta semana");
    expect(html).toContain('aria-labelledby="ranking-semanal"');
    expect(html).toMatch(/<a href="\/u\/ana"[^>]*>Ana Gómez<\/a>/);
    expect(html).toContain("89 pts");
    expect(html).toContain("10 de 10 correctas");
  });

  it("el histórico cuenta partidas en singular y plural", () => {
    const one = render([{ place: 1, userId: "u", username: "a", displayName: null, avatarUrl: null, score: 8, games: 1 }]);
    const many = render([{ place: 1, userId: "u", username: "a", displayName: null, avatarUrl: null, score: 8, games: 4 }]);
    expect(one).toContain("1 partida<");
    expect(many).toContain("4 partidas");
  });

  it("marca con «(vos)» solo la fila de quien mira", () => {
    const rows = [weekly(), weekly({ place: 2, userId: "u1", username: "beto", displayName: "Beto" })];
    const html = render(rows, "u1");
    expect(html.match(/\(vos\)/g)).toHaveLength(1);
    expect(render(rows, null)).not.toContain("(vos)");
  });

  it("sin avatar muestra la inicial, sin imagen", () => {
    const html = render([weekly({ avatarUrl: null })]);
    expect(html).toContain(">A<");
    expect(html).not.toContain("<img");
  });

  it("con avatar lo muestra con texto alternativo vacío (el nombre ya está al lado)", () => {
    const html = render([weekly({ avatarUrl: "https://avatars.githubusercontent.com/u/1" })]);
    expect(html).toContain('src="https://avatars.githubusercontent.com/u/1"');
    expect(html).toContain('alt=""');
  });

  it("una persona sin usuario no lleva enlace", () => {
    const html = render([weekly({ username: null, displayName: null })]);
    expect(html).toContain("Jugador");
    expect(html).not.toContain("<a ");
  });
});
