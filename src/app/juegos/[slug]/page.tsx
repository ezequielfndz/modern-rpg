import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";
import { ArcaneBackdrop } from "@/components/decor/arcane-backdrop";
import { ReviewsSection } from "@/components/reviews/reviews-section";
import { coverUrl } from "@/lib/games/cover";
import { getGameBySlug } from "@/lib/games/queries";
import { SITE_URL } from "@/lib/site";

export async function generateMetadata({ params }: PageProps<"/juegos/[slug]">): Promise<Metadata> {
  await connection();
  const { slug } = await params;
  const game = await getGameBySlug(slug);
  if (!game) return { title: "Juego no encontrado | Modern RPG" };

  const cover = coverUrl(game.cover_path);
  const description = `Reseña de ${game.title} (${game.studio}, ${game.release_year}): ${game.rating}/10.`;
  return {
    title: `${game.title} | Modern RPG`,
    description,
    alternates: { canonical: `${SITE_URL}/juegos/${game.slug}` },
    openGraph: {
      title: game.title,
      description,
      type: "article",
      url: `${SITE_URL}/juegos/${game.slug}`,
      images: cover ? [{ url: cover }] : undefined,
    },
    robots: game.is_placeholder ? { index: false } : undefined,
  };
}

export default function GamePage({ params }: PageProps<"/juegos/[slug]">) {
  return (
    <article className="relative overflow-x-clip mx-auto w-full max-w-6xl px-4 py-10">
      <div className="hero-glow absolute inset-x-0 top-0 -z-10 h-96" aria-hidden="true" />
      <ArcaneBackdrop className="top-16 -right-48 w-[52rem]" />
      <Link href="/juegos" className="text-sm text-muted-foreground hover:text-foreground">
        ← Todos los juegos
      </Link>
      <Suspense fallback={<p className="mt-6 text-muted-foreground">Cargando juego…</p>}>
        <GameDetail params={params} />
      </Suspense>
    </article>
  );
}

async function GameDetail({ params }: { params: PageProps<"/juegos/[slug]">["params"] }) {
  await connection();
  const { slug } = await params;
  const game = await getGameBySlug(slug);
  if (!game) notFound();

  const cover = coverUrl(game.cover_path);

  // Datos estructurados para buscadores. Los juegos de ejemplo no los llevan.
  // Se escapa "<" para que el contenido no pueda cerrar la etiqueta <script>.
  const jsonLd = game.is_placeholder
    ? null
    : JSON.stringify({
        "@context": "https://schema.org",
        "@type": "Review",
        itemReviewed: {
          "@type": "VideoGame",
          name: game.title,
          genre: game.genres,
          gamePlatform: game.platforms,
          publisher: { "@type": "Organization", name: game.studio },
        },
        reviewRating: { "@type": "Rating", ratingValue: game.rating, bestRating: 10, worstRating: 1 },
        author: { "@type": "Person", name: "Ezequiel" },
      }).replace(/</g, "\\u003c");

  return (
    <div className="mt-6 grid gap-8 md:grid-cols-[18rem_1fr]">
      <div className="relative aspect-[3/4] w-full max-w-72 overflow-hidden rounded-lg border border-border bg-muted">
        {cover ? (
          <Image src={cover} alt={`Portada de ${game.title}`} fill sizes="288px" className="object-cover" priority />
        ) : (
          <div aria-hidden="true" className="flex h-full items-center justify-center font-display text-7xl text-muted-foreground">
            {game.title.charAt(0)}
          </div>
        )}
      </div>

      <div>
        {game.is_placeholder && (
          <p className="mb-3 inline-block rounded-md border border-dashed border-border px-2 py-0.5 text-xs text-muted-foreground">
            Ejemplo: contenido provisorio
          </p>
        )}
        <h1 className="text-3xl font-bold text-balance sm:text-4xl">{game.title}</h1>
        <p className="mt-2 text-muted-foreground">
          {game.studio} · {game.release_year}
        </p>

        <dl className="glass mt-6 grid gap-4 rounded-xl p-5 sm:grid-cols-3">
          <div>
            <dt className="text-sm text-muted-foreground">Puntaje de Ezequiel</dt>
            <dd className="mt-1 font-display text-3xl font-bold text-primary">{game.rating}<span className="sr-only"> de 10</span></dd>
          </div>
          <div>
            <dt className="text-sm text-muted-foreground">Plataformas</dt>
            <dd className="mt-1">{game.platforms.join(", ")}</dd>
          </div>
          <div>
            <dt className="text-sm text-muted-foreground">Géneros</dt>
            <dd className="mt-1">{game.genres.join(", ")}</dd>
          </div>
        </dl>

        <h2 className="mt-8 font-display text-2xl font-bold">Reseña</h2>
        {/* Texto plano: React escapa el contenido, nunca se interpreta como HTML. */}
        <p className="mt-3 max-w-prose whitespace-pre-line leading-7">
          {game.review_body || "La reseña de este juego todavía no está escrita."}
        </p>
      </div>

      <div className="md:col-span-2">
        <Suspense fallback={<p className="text-muted-foreground">Cargando reseñas…</p>}>
          <ReviewsSection gameId={game.id} slug={game.slug} />
        </Suspense>
      </div>

      {jsonLd && <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd }} />}
    </div>
  );
}
