import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";

vi.mock("next/navigation", () => ({ useRouter: () => ({ refresh: vi.fn(), push: vi.fn() }) }));
vi.mock("@/lib/reviews/actions", () => ({ deleteReview: vi.fn(), saveReview: vi.fn() }));
vi.mock("@/lib/reports/actions", () => ({ reportContent: vi.fn() }));
vi.mock("@/lib/votes/actions", () => ({ castVote: vi.fn() }));
vi.mock("next/link", () => ({
  default: ({ href, children, ...rest }: { href: string; children: React.ReactNode }) => (
    <a href={href} {...rest}>
      {children}
    </a>
  ),
}));

import { ReviewList } from "./review-list";
import type { ReviewItem } from "@/lib/reviews/types";

function review(over: Partial<ReviewItem> = {}): ReviewItem {
  return {
    id: "r1",
    user_id: "u1",
    author: "Ana",
    username: "ana",
    rating: 8,
    body: "Una reseña normal con suficiente texto.",
    created_at: "2026-11-25T15:00:00Z",
    ...over,
  };
}

describe("ReviewList: marca de reseña de la semana", () => {
  it("la reseña que ganó una semana lleva la marca", () => {
    const html = renderToStaticMarkup(
      <ReviewList reviews={[review()]} currentUserId={null} isAdmin={false} winnerIds={new Set(["r1"])} />,
    );

    expect(html).toContain("Reseña de la semana");
  });

  it("solo la ganadora la lleva", () => {
    const html = renderToStaticMarkup(
      <ReviewList
        reviews={[review({ id: "r1" }), review({ id: "r2", user_id: "u2", author: "Beto", username: "beto" })]}
        currentUserId={null}
        isAdmin={false}
        winnerIds={new Set(["r2"])}
      />,
    );

    expect(html.match(/Reseña de la semana/g)).toHaveLength(1);
  });

  it("sin ganadoras no hay marca", () => {
    const html = renderToStaticMarkup(
      <ReviewList reviews={[review()]} currentUserId={null} isAdmin={false} winnerIds={new Set()} />,
    );
    const sinProp = renderToStaticMarkup(<ReviewList reviews={[review()]} currentUserId={null} isAdmin={false} />);

    expect(html).not.toContain("Reseña de la semana");
    expect(sinProp).not.toContain("Reseña de la semana");
  });
});
