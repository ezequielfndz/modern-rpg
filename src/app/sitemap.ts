import type { MetadataRoute } from "next";
import { connection } from "next/server";
import { listSlugs } from "@/lib/games/queries";
import { SITE_URL } from "@/lib/site";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  // Se arma en cada petición para que un juego nuevo aparezca sin redeploy.
  await connection();

  const pages: MetadataRoute.Sitemap = [
    { url: SITE_URL },
    { url: `${SITE_URL}/juegos` },
    { url: `${SITE_URL}/reglas` },
    { url: `${SITE_URL}/semana` },
    { url: `${SITE_URL}/trivia` },
    { url: `${SITE_URL}/discusiones` },
    { url: `${SITE_URL}/sugerencias` },
    { url: `${SITE_URL}/privacidad` },
    { url: `${SITE_URL}/terminos` },
  ];

  try {
    const slugs = await listSlugs();
    return [...pages, ...slugs.map((slug) => ({ url: `${SITE_URL}/juegos/${slug}` }))];
  } catch {
    return pages;
  }
}
