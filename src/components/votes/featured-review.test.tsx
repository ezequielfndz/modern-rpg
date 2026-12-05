import { renderToStaticMarkup } from "react-dom/server";
import { beforeEach, describe, expect, it, vi } from "vitest";

const getFeaturedReview = vi.fn();

vi.mock("next/server", () => ({ connection: async () => undefined }));
vi.mock("@/lib/votes/queries", () => ({ getFeaturedReview: () => getFeaturedReview() }));
vi.mock("next/link", () => ({
  default: ({ href, children, ...rest }: { href: string; children: React.ReactNode }) => (
    <a href={href} {...rest}>
      {children}
    </a>
  ),
}));

import { FeaturedReview, FeaturedReviewCard } from "./featured-review";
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

beforeEach(() => vi.clearAllMocks());

describe("FeaturedReviewCard", () => {
  it("muestra la ganadora con semana, votos, juego, autor y texto", () => {
    const html = renderToStaticMarkup(<FeaturedReviewCard winner={winner()} />);

    expect(html).toContain("Reseña de la semana");
    expect(html).toContain("Semana del 23 de noviembre");
    expect(html).toContain("4 votos");
    expect(html).toContain('href="/juegos/elden-ring"');
    expect(html).toContain('href="/u/ana"');
    expect(html).toContain("Una reseña ganadora con suficiente texto.");
    expect(html).toContain('href="/semana"');
  });

  it("usa el singular con un solo voto", () => {
    const html = renderToStaticMarkup(<FeaturedReviewCard winner={winner({ vote_count: 1 })} />);

    expect(html).toContain("1 voto");
    expect(html).not.toContain("1 votos");
  });

  it("muestra el texto como texto, sin crear elementos", () => {
    const evil = winner();
    evil.review.body = '<script>alert(1)</script><img src=x onerror="alert(2)">';

    const html = renderToStaticMarkup(<FeaturedReviewCard winner={evil} />);

    expect(html).not.toContain("<script");
    expect(html).not.toContain("<img");
  });

  it("sin ganadora invita a votar y no inventa una reseña", () => {
    const html = renderToStaticMarkup(<FeaturedReviewCard winner={null} />);

    expect(html).toContain("Todavía no hay una ganadora");
    expect(html).toContain("Votar esta semana");
    expect(html).toContain('href="/semana"');
    expect(html).not.toContain("blockquote");
  });
});

describe("FeaturedReview", () => {
  it("lee la última ganadora y la muestra", async () => {
    getFeaturedReview.mockResolvedValue(winner());

    const html = renderToStaticMarkup(await FeaturedReview());

    expect(html).toContain("Elden Ring");
  });

  it("si todavía no hubo ganadora muestra la invitación", async () => {
    getFeaturedReview.mockResolvedValue(null);

    const html = renderToStaticMarkup(await FeaturedReview());

    expect(html).toContain("Todavía no hay una ganadora");
  });

  it("si la base falla, la portada no se rompe: muestra la invitación", async () => {
    getFeaturedReview.mockRejectedValue(new Error("db caída"));

    const html = renderToStaticMarkup(await FeaturedReview());

    expect(html).toContain("Todavía no hay una ganadora");
  });
});
