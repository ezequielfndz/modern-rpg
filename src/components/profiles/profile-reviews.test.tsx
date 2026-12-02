import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";

vi.mock("next/link", () => ({
  default: ({ href, children, ...rest }: { href: string; children: React.ReactNode }) => (
    <a href={href} {...rest}>
      {children}
    </a>
  ),
}));

import { ProfileReviews } from "./profile-reviews";
import type { ProfileReview } from "@/lib/profiles/types";

function review(over: Partial<ProfileReview> = {}): ProfileReview {
  return {
    id: "r1",
    rating: 9,
    body: "Una reseña con suficiente texto para leer.",
    created_at: "2026-11-30T12:00:00Z",
    game: { slug: "chrono-trigger", title: "Chrono Trigger" },
    ...over,
  };
}

describe("ProfileReviews", () => {
  it("cada reseña muestra el juego con enlace, el texto y la puntuación como número", () => {
    const html = renderToStaticMarkup(<ProfileReviews reviews={[review()]} />);

    expect(html).toContain('href="/juegos/chrono-trigger"');
    expect(html).toContain("Chrono Trigger");
    expect(html).toContain("Una reseña con suficiente texto para leer.");
    expect(html).toMatch(/>9<span class="sr-only"> de 10<\/span>/);
    expect(html).not.toContain("9/10");
  });

  it("una reseña sin puntuación no muestra puntaje", () => {
    const html = renderToStaticMarkup(<ProfileReviews reviews={[review({ rating: null })]} />);
    expect(html).not.toContain("sr-only");
  });

  it("sin reseñas avisa que todavía no escribió ninguna", () => {
    const html = renderToStaticMarkup(<ProfileReviews reviews={[]} />);
    expect(html).toContain("Todavía no escribió reseñas");
  });

  it("muestra HTML como texto, sin crear elementos", () => {
    const html = renderToStaticMarkup(
      <ProfileReviews reviews={[review({ body: "<script>alert(1)</script> con texto de relleno" })]} />,
    );
    expect(html).not.toContain("<script");
    expect(html).toContain("&lt;script&gt;");
  });
});
