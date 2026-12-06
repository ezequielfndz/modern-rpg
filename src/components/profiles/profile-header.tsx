import Image from "next/image";
import Link from "next/link";
import { BadgeChip } from "@/components/badges/badge-chip";
import { backgroundStyle } from "@/lib/badges/background-styles";
import type { BackgroundId } from "@/lib/badges/backgrounds";
import type { Badge } from "@/lib/badges/types";
import type { PublicProfile } from "@/lib/profiles/types";

// Cabecera del perfil público. Todos los textos de la persona (nombre, descripción,
// personajes) se muestran como texto: React escapa el contenido.
export function ProfileHeader({
  profile,
  editHref,
  badge,
  background,
}: {
  profile: PublicProfile;
  // Solo se pasa cuando quien mira es la dueña o el dueño del perfil.
  editHref?: string;
  // Insignia destacada al lado del nombre y fondo elegido (opcionales).
  badge?: Badge | null;
  background?: BackgroundId;
}) {
  const name = profile.display_name ?? `@${profile.username}`;
  const memberSince = new Date(profile.created_at).toLocaleDateString("es-AR", {
    timeZone: "UTC",
    month: "long",
    year: "numeric",
  });

  return (
    <header
      data-profile-bg={background && backgroundStyle(background) ? background : undefined}
      style={background ? backgroundStyle(background) : undefined}
      className="glass flex flex-col gap-6 rounded-xl p-6 sm:flex-row sm:items-start"
    >
      {profile.avatar_url ? (
        <Image
          src={profile.avatar_url}
          alt={`Avatar de ${name}`}
          width={112}
          height={112}
          className="size-28 shrink-0 rounded-full border border-border object-cover"
        />
      ) : (
        <div
          aria-hidden="true"
          className="flex size-28 shrink-0 items-center justify-center rounded-full border border-border bg-muted font-display text-4xl text-muted-foreground"
        >
          {name.replace("@", "").charAt(0).toUpperCase()}
        </div>
      )}

      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
          <h1 className="font-display text-3xl font-bold text-balance sm:text-4xl">{name}</h1>
          {badge && <BadgeChip badge={badge} idPrefix="cabecera" />}
        </div>
        <p className="mt-1 text-muted-foreground">
          {profile.display_name && <>@{profile.username} · </>}
          Miembro desde {memberSince}
        </p>

        {editHref && (
          <Link
            href={editHref}
            className="mt-4 inline-flex h-8 items-center rounded-md border border-border px-2.5 text-sm font-medium transition-colors hover:bg-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
          >
            Editar perfil
          </Link>
        )}

        {profile.bio && <p className="mt-4 max-w-prose whitespace-pre-line leading-7">{profile.bio}</p>}

        {profile.favorite_characters.length > 0 && (
          <div className="mt-4">
            <h2 className="text-sm font-semibold uppercase tracking-[0.12em] text-primary">
              Personajes favoritos
            </h2>
            <ul className="mt-2 flex flex-wrap gap-2">
              {profile.favorite_characters.map((character) => (
                <li key={character} className="rounded-md border border-border px-2.5 py-1 text-sm">
                  {character}
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>
    </header>
  );
}
