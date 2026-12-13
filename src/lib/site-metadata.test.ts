import { describe, expect, it } from "vitest";
import { SITE_URL } from "./site";
import { SITE_NAME, siteMetadata } from "./site-metadata";

describe("siteMetadata", () => {
  it("resuelve las direcciones relativas contra la del sitio", () => {
    expect(siteMetadata.metadataBase?.toString()).toBe(new URL(SITE_URL).toString());
  });

  it("conserva el título y la descripción de siempre", () => {
    expect(siteMetadata.title).toBe("Modern RPG | Reseñas de juegos RPG");
    expect(siteMetadata.description).toBe("Reseñas, guías y trivias de juegos RPG, con la opinión de la comunidad.");
  });

  it("al compartir un enlace muestra el nombre del sitio, en español y con imagen grande", () => {
    expect(siteMetadata.openGraph).toMatchObject({
      type: "website",
      siteName: SITE_NAME,
      locale: "es_AR",
      title: siteMetadata.title,
      description: siteMetadata.description,
    });
    expect(siteMetadata.twitter).toMatchObject({ card: "summary_large_image", title: siteMetadata.title });
  });

  it("el nombre del sitio es Modern RPG", () => {
    expect(SITE_NAME).toBe("Modern RPG");
  });
});
