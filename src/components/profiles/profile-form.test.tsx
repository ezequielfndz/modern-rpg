import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";

// El formulario usa el router y la acción del servidor; acá no hacen falta.
vi.mock("next/navigation", () => ({ useRouter: () => ({ refresh: vi.fn(), push: vi.fn() }) }));
vi.mock("@/lib/profiles/actions", () => ({ saveProfile: vi.fn(), setFavorite: vi.fn() }));
vi.mock("next/link", () => ({
  default: ({ href, children, ...rest }: { href: string; children: React.ReactNode }) => (
    <a href={href} {...rest}>
      {children}
    </a>
  ),
}));

import { ProfileForm } from "./profile-form";

const profile = {
  display_name: "Ezequiel F.",
  username: "ezequiel",
  bio: "Fan de los JRPG.",
  favorite_characters: ["Aerith", "Geralt"],
};

describe("ProfileForm", () => {
  it("muestra los campos con los datos actuales", () => {
    const html = renderToStaticMarkup(<ProfileForm profile={profile} />);

    expect(html).toContain("Nombre");
    expect(html).toContain("Usuario");
    expect(html).toContain("Descripción");
    expect(html).toContain('value="Ezequiel F."');
    expect(html).toContain('value="ezequiel"');
    expect(html).toContain("Fan de los JRPG.");
    expect(html).toContain("Guardar cambios");
  });

  it("los campos tienen los mismos límites que la validación", () => {
    const html = renderToStaticMarkup(<ProfileForm profile={profile} />);

    expect(html).toContain('maxLength="40"');
    expect(html).toContain('maxLength="20"');
    expect(html).toContain('maxLength="280"');
  });

  it("ofrece tres campos de personaje favorito, con los actuales y uno vacío", () => {
    const html = renderToStaticMarkup(<ProfileForm profile={profile} />);

    expect(html.match(/name="favorite_characters"/g)?.length).toBe(3);
    expect(html).toContain('value="Aerith"');
    expect(html).toContain('value="Geralt"');
    expect(html).toContain("Personaje favorito 3");
  });

  it("sin nombre ni descripción los campos quedan vacíos, sin 'null'", () => {
    const html = renderToStaticMarkup(
      <ProfileForm profile={{ ...profile, display_name: null, bio: null, favorite_characters: [] }} />,
    );
    expect(html).not.toContain("null");
  });

  it("al abrirse no muestra mensajes de guardado ni de error", () => {
    const html = renderToStaticMarkup(<ProfileForm profile={profile} />);
    expect(html).not.toContain("Perfil guardado");
    expect(html).not.toContain('role="alert"');
  });
});
