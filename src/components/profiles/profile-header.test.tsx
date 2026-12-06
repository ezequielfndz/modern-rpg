import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";

// Imagen simple: así la prueba no depende de la configuración de next/image.
vi.mock("next/image", () => ({
  // eslint-disable-next-line @next/next/no-img-element
  default: ({ src, alt }: { src: string; alt: string }) => <img src={src} alt={alt} />,
}));

vi.mock("next/link", () => ({
  default: ({ href, children, ...rest }: { href: string; children: React.ReactNode }) => (
    <a href={href} {...rest}>
      {children}
    </a>
  ),
}));

import { ProfileHeader } from "./profile-header";
import type { PublicProfile } from "@/lib/profiles/types";
import type { Badge } from "@/lib/badges/types";

function profile(over: Partial<PublicProfile> = {}): PublicProfile {
  return {
    id: "u1",
    username: "ezequiel",
    display_name: "Ezequiel F.",
    avatar_url: "https://avatars.githubusercontent.com/u/1?v=4",
    bio: "Fan de los JRPG.",
    favorite_characters: ["Aerith", "Geralt"],
    created_at: "2026-11-30T12:00:00Z",
    ...over,
  };
}

describe("ProfileHeader", () => {
  it("muestra el nombre como título, el usuario, la descripción y desde cuándo es miembro", () => {
    const html = renderToStaticMarkup(<ProfileHeader profile={profile()} />);

    expect(html).toMatch(/<h1[^>]*>Ezequiel F\.<\/h1>/);
    expect(html).toContain("@ezequiel");
    expect(html).toContain("Fan de los JRPG.");
    expect(html).toContain("noviembre de 2026");
  });

  it("sin nombre usa el usuario como título", () => {
    const html = renderToStaticMarkup(<ProfileHeader profile={profile({ display_name: null })} />);
    expect(html).toMatch(/<h1[^>]*>@ezequiel<\/h1>/);
  });

  it("lista los personajes favoritos y se omite la sección si no hay", () => {
    const withCharacters = renderToStaticMarkup(<ProfileHeader profile={profile()} />);
    const without = renderToStaticMarkup(<ProfileHeader profile={profile({ favorite_characters: [] })} />);

    expect(withCharacters).toContain("Personajes favoritos");
    expect(withCharacters).toContain("Aerith");
    expect(withCharacters).toContain("Geralt");
    expect(without).not.toContain("Personajes favoritos");
  });

  it("sin descripción no deja un párrafo vacío", () => {
    const html = renderToStaticMarkup(<ProfileHeader profile={profile({ bio: null })} />);
    expect(html).not.toContain("<p></p>");
  });

  it("muestra el avatar, o la inicial si no hay", () => {
    const withAvatar = renderToStaticMarkup(<ProfileHeader profile={profile()} />);
    const without = renderToStaticMarkup(<ProfileHeader profile={profile({ avatar_url: null })} />);

    expect(withAvatar).toContain("avatars.githubusercontent.com");
    expect(without).not.toContain("<img");
    expect(without).toContain(">E<");
  });

  it("con editHref ofrece 'Editar perfil'; sin él no", () => {
    const own = renderToStaticMarkup(<ProfileHeader profile={profile()} editHref="/perfil" />);
    const other = renderToStaticMarkup(<ProfileHeader profile={profile()} />);

    expect(own).toContain('href="/perfil"');
    expect(own).toContain("Editar perfil");
    expect(other).not.toContain("Editar perfil");
  });

  it("muestra HTML como texto, sin crear elementos", () => {
    const evil = '<script>alert(1)</script><img src=x onerror="alert(2)">';
    const html = renderToStaticMarkup(
      <ProfileHeader
        profile={profile({
          bio: evil,
          display_name: "<b>Mal</b>",
          favorite_characters: ["<i>Mal</i>"],
          avatar_url: null,
        })}
      />,
    );

    expect(html).not.toContain("<script");
    expect(html).not.toContain("<img");
    expect(html).not.toContain("<b>Mal");
    expect(html).not.toContain("<i>Mal");
    expect(html).toContain("&lt;script&gt;alert(1)&lt;/script&gt;");
  });
});

const pionero: Badge = {
  slug: "pionero",
  name: "Pionero",
  description: "Tu cuenta es anterior al 1 de enero de 2027.",
  background: "pergamino_dorado",
  sort: 7,
  manual: false,
};

describe("ProfileHeader con insignia y fondo", () => {
  it("muestra la insignia destacada al lado del nombre, dentro de la misma fila", () => {
    const html = renderToStaticMarkup(<ProfileHeader profile={profile()} badge={pionero} />);

    expect(html).toMatch(/<h1[^>]*>Ezequiel F\.<\/h1>\s*<span[^>]*class="group/);
    expect(html).toContain("Pionero");
    expect(html).toContain('role="tooltip"');
  });

  it("sin insignia no dibuja nada extra", () => {
    const html = renderToStaticMarkup(<ProfileHeader profile={profile()} />);

    expect(html).not.toContain('role="tooltip"');
    expect(html).not.toContain("data-profile-bg");
  });

  it("aplica el fondo elegido y no decora con el estándar", () => {
    const aurora = renderToStaticMarkup(<ProfileHeader profile={profile()} background="aurora" />);
    const standard = renderToStaticMarkup(<ProfileHeader profile={profile()} background="pergamino" />);

    expect(aurora).toContain('data-profile-bg="aurora"');
    expect(aurora).toContain("background-image");
    expect(standard).not.toContain("background-image");
  });
});
