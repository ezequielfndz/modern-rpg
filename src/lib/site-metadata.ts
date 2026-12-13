import type { Metadata } from "next";
import { SITE_URL } from "@/lib/site";

export const SITE_NAME = "Modern RPG";

const TITLE = "Modern RPG | Reseñas de juegos RPG";
const DESCRIPTION = "Reseñas, guías y trivias de juegos RPG, con la opinión de la comunidad.";

// Metadatos de todo el sitio. La imagen para compartir sale de `opengraph-image.png`.
export const siteMetadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: TITLE,
  description: DESCRIPTION,
  applicationName: SITE_NAME,
  openGraph: {
    type: "website",
    siteName: SITE_NAME,
    locale: "es_AR",
    title: TITLE,
    description: DESCRIPTION,
  },
  twitter: {
    card: "summary_large_image",
    title: TITLE,
    description: DESCRIPTION,
  },
};
