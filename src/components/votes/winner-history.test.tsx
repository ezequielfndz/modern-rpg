import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";

vi.mock("next/link", () => ({
  default: ({ href, children, ...rest }: { href: string; children: React.ReactNode }) => (
    <a href={href} {...rest}>
      {children}
    </a>
  ),
}));

import { WinnerHistory } from "./winner-history";
import type { Winner } from "@/lib/votes/types";

function winner(over: Partial<Winner> = {}): Winner {
  return {
    week_start: "2026-11-23",
    vote_count: 4,
    review: {
      id: "r1",
      user_id: "u1",
      body: "Una reseña ganadora con suficiente texto.",
      rating: 9,
      created_at: "2026-11-25T15:00:00Z",
      author: { username: "ana" },
      game: { slug: "elden-ring", title: "Elden Ring" },
    },
    ...over,
  };
}

describe("WinnerHistory", () => {
  it("sin semanas cerradas lo dice", () => {
    expect(renderToStaticMarkup(<WinnerHistory winners={[]} />)).toContain("Todavía no se cerró ninguna semana");
  });

  it("muestra la semana, el juego, el autor y los votos", () => {
    const html = renderToStaticMarkup(<WinnerHistory winners={[winner()]} />);

    expect(html).toContain("Semana del 23 de noviembre");
    expect(html).toContain('href="/juegos/elden-ring"');
    expect(html).toContain('href="/u/ana"');
    expect(html).toContain("4 votos");
  });

  it("usa el singular con un solo voto", () => {
    const html = renderToStaticMarkup(<WinnerHistory winners={[winner({ vote_count: 1 })]} />);

    expect(html).toContain("1 voto");
    expect(html).not.toContain("1 votos");
  });

  it("muestra el texto como texto", () => {
    const evil = winner();
    evil.review.body = "<script>alert(1)</script>";

    const html = renderToStaticMarkup(<WinnerHistory winners={[evil]} />);

    expect(html).not.toContain("<script");
  });
});
