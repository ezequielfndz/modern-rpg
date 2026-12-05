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
import { weekStartOf } from "@/lib/votes/week";

const NOW = new Date().toISOString();
const LAST_MONTH = new Date(Date.now() - 30 * 24 * 3600 * 1000).toISOString();

function review(over: Partial<ReviewItem> = {}): ReviewItem {
  return {
    id: "r1",
    user_id: "u1",
    author: "Ana",
    username: "ana",
    rating: 8,
    body: "Una reseña normal con suficiente texto.",
    created_at: NOW,
    ...over,
  };
}

const voting = (myVoteId: string | null = null) => ({ currentWeek: weekStartOf(), myVoteId });

describe("ReviewList: votar la reseña de la semana", () => {
  it("quien tiene sesión puede votar una reseña de esta semana de otra persona", () => {
    const html = renderToStaticMarkup(
      <ReviewList reviews={[review()]} currentUserId="u2" isAdmin={false} voting={voting()} />,
    );

    expect(html).toContain("Votar esta reseña");
  });

  it("no se puede votar la reseña propia", () => {
    const html = renderToStaticMarkup(
      <ReviewList reviews={[review({ user_id: "u2" })]} currentUserId="u2" isAdmin={false} voting={voting()} />,
    );

    expect(html).not.toContain("Votar esta reseña");
  });

  it("una reseña de una semana pasada ya no compite", () => {
    const html = renderToStaticMarkup(
      <ReviewList reviews={[review({ created_at: LAST_MONTH })]} currentUserId="u2" isAdmin={false} voting={voting()} />,
    );

    expect(html).not.toContain("Votar esta reseña");
  });

  it("la reseña que ya votaste dice 'Tu voto'", () => {
    const html = renderToStaticMarkup(
      <ReviewList reviews={[review()]} currentUserId="u2" isAdmin={false} voting={voting("r1")} />,
    );

    expect(html).toContain("Tu voto");
    expect(html).not.toContain("Votar esta reseña");
  });

  it("si ya votaste otra reseña, esta no ofrece votar", () => {
    const html = renderToStaticMarkup(
      <ReviewList reviews={[review()]} currentUserId="u2" isAdmin={false} voting={voting("otra")} />,
    );

    expect(html).not.toContain("Votar esta reseña");
    expect(html).not.toContain("Tu voto");
  });

  it("sin sesión o sin votación habilitada no hay botón", () => {
    const visitor = renderToStaticMarkup(<ReviewList reviews={[review()]} currentUserId={null} isAdmin={false} />);
    const off = renderToStaticMarkup(<ReviewList reviews={[review()]} currentUserId="u2" isAdmin={false} />);

    expect(visitor).not.toContain("Votar esta reseña");
    expect(off).not.toContain("Votar esta reseña");
  });
});
