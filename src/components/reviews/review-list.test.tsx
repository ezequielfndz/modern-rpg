import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";

// Los botones de borrar usan el router y las acciones del servidor; acá no hacen falta.
vi.mock("next/navigation", () => ({ useRouter: () => ({ refresh: vi.fn(), push: vi.fn() }) }));
vi.mock("@/lib/reviews/actions", () => ({ deleteReview: vi.fn(), saveReview: vi.fn() }));
vi.mock("@/lib/reports/actions", () => ({ reportContent: vi.fn() }));
// Enlace simple: así la prueba no depende del router de Next.
vi.mock("next/link", () => ({
  default: ({ href, children, ...rest }: { href: string; children: React.ReactNode }) => (
    <a href={href} {...rest}>
      {children}
    </a>
  ),
}));

import { RatingSummary } from "./rating-summary";
import { ReviewList } from "./review-list";
import type { ReviewItem } from "@/lib/reviews/types";

function review(over: Partial<ReviewItem>): ReviewItem {
  return {
    id: "r1",
    user_id: "u1",
    author: "Ana",
    username: "ana",
    rating: 8,
    body: "Una reseña normal con suficiente texto.",
    created_at: "2026-11-30T12:00:00Z",
    ...over,
  };
}

describe("ReviewList", () => {
  it("muestra HTML y script como texto, sin crear elementos", () => {
    const evil = '<script>alert(1)</script><img src=x onerror="alert(2)">';
    const html = renderToStaticMarkup(
      <ReviewList reviews={[review({ body: evil, author: "<b>Mal</b>" })]} currentUserId={null} isAdmin={false} />,
    );

    expect(html).not.toContain("<script");
    expect(html).not.toContain("<img");
    expect(html).not.toContain("<b>Mal");
    expect(html).toContain("&lt;script&gt;alert(1)&lt;/script&gt;");
  });

  it("el nombre del autor lleva a su perfil", () => {
    const html = renderToStaticMarkup(
      <ReviewList reviews={[review({ author: "Ana", username: "ana_rpg" })]} currentUserId={null} isAdmin={false} />,
    );
    expect(html).toContain('href="/u/ana_rpg"');
    expect(html).toContain(">Ana</a>");
  });

  it("sin usuario público el nombre se muestra sin enlace", () => {
    const html = renderToStaticMarkup(
      <ReviewList reviews={[review({ author: "Ana", username: null })]} currentUserId={null} isAdmin={false} />,
    );
    expect(html).toContain("Ana");
    expect(html).not.toContain("/u/");
  });

  it("avisa cuando todavía no hay reseñas", () => {
    const html = renderToStaticMarkup(<ReviewList reviews={[]} currentUserId={null} isAdmin={false} />);
    expect(html).toContain("Todavía no hay reseñas");
  });

  it("una reseña sin puntuación no muestra puntaje", () => {
    const html = renderToStaticMarkup(
      <ReviewList reviews={[review({ rating: null })]} currentUserId={null} isAdmin={false} />,
    );
    expect(html).not.toContain("/10");
  });

  it("muestra la puntuación solo como número, sin barra", () => {
    const html = renderToStaticMarkup(<ReviewList reviews={[review({ rating: 8 })]} currentUserId={null} isAdmin={false} />);
    expect(html).not.toContain("8/10");
    expect(html).toMatch(/>8<span class="sr-only"> de 10<\/span>/);
  });

  it("el autor ve 'Editar reseña' y lleva al formulario; los demás no", () => {
    const list = [review({ user_id: "u1" })];
    const own = renderToStaticMarkup(<ReviewList reviews={list} currentUserId="u1" isAdmin={false} />);
    const admin = renderToStaticMarkup(<ReviewList reviews={list} currentUserId="a1" isAdmin />);
    const visitor = renderToStaticMarkup(<ReviewList reviews={list} currentUserId={null} isAdmin={false} />);

    expect(own).toContain("Editar reseña");
    expect(own).toContain('href="#review-form"');
    expect(admin).not.toContain("Editar reseña");
    expect(visitor).not.toContain("Editar reseña");
  });

  it("el botón de borrar aparece para el autor y el admin, no para el resto", () => {
    const list = [review({ user_id: "u1" })];
    const own = renderToStaticMarkup(<ReviewList reviews={list} currentUserId="u1" isAdmin={false} />);
    const admin = renderToStaticMarkup(<ReviewList reviews={list} currentUserId="a1" isAdmin />);
    const other = renderToStaticMarkup(<ReviewList reviews={list} currentUserId="u2" isAdmin={false} />);
    const visitor = renderToStaticMarkup(<ReviewList reviews={list} currentUserId={null} isAdmin={false} />);

    expect(own).toContain("Borrar");
    expect(admin).toContain("Borrar");
    expect(other).not.toContain("Borrar");
    expect(visitor).not.toContain("Borrar");
  });
});

describe("RatingSummary", () => {
  it("un juego sin puntuaciones muestra 'Sin puntuaciones', no NaN ni 0", () => {
    const html = renderToStaticMarkup(<RatingSummary ratings={[]} />);
    expect(html).toContain("Sin puntuaciones");
    expect(html).not.toContain("NaN");
    expect(html).not.toContain("0/10");
  });

  it("muestra el promedio y la cantidad", () => {
    const html = renderToStaticMarkup(<RatingSummary ratings={[8, 9, 9]} />);
    expect(html).toContain("8.7");
    expect(html).not.toContain("8.7/10");
    expect(html).toContain("3 puntuaciones");
  });

  it("usa el singular con una sola puntuación", () => {
    const html = renderToStaticMarkup(<RatingSummary ratings={[7]} />);
    expect(html).toContain("1 puntuación");
    expect(html).not.toContain("1 puntuaciones");
  });
});

describe("ReviewList: reportar reseñas", () => {
  it("quien tiene sesión puede reportar la reseña de otra persona", () => {
    const html = renderToStaticMarkup(
      <ReviewList reviews={[review({ user_id: "u1" })]} currentUserId="u2" isAdmin={false} />,
    );

    expect(html).toContain("Reportar");
  });

  it("no se puede reportar la reseña propia", () => {
    const html = renderToStaticMarkup(
      <ReviewList reviews={[review({ user_id: "u1" })]} currentUserId="u1" isAdmin={false} />,
    );

    expect(html).not.toContain("Reportar");
  });

  it("sin sesión no aparece el botón de reportar", () => {
    const html = renderToStaticMarkup(
      <ReviewList reviews={[review({ user_id: "u1" })]} currentUserId={null} isAdmin={false} />,
    );

    expect(html).not.toContain("Reportar");
  });
});
