import type { MetadataRoute } from "next";
import { SITE_URL } from "@/lib/site";

// Lo privado o sin valor para un buscador: el panel, el retorno del acceso, la cuenta propia
// y las partidas de la trivia (cada una es de una sola persona).
const PRIVATE_PATHS = ["/admin", "/auth", "/perfil", "/mi-perfil", "/aportes", "/trivia/jugar", "/trivia/resultado"];

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [{ userAgent: "*", allow: "/", disallow: PRIVATE_PATHS }],
    sitemap: `${SITE_URL}/sitemap.xml`,
  };
}
