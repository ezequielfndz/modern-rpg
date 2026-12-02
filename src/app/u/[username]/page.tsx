import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";
import { ArcaneBackdrop } from "@/components/decor/arcane-backdrop";
import { FavoritesGrid } from "@/components/profiles/favorites-grid";
import { ProfileHeader } from "@/components/profiles/profile-header";
import { ProfileReviews } from "@/components/profiles/profile-reviews";
import { getCurrentUser } from "@/lib/auth/session";
import { getProfileByUsername, listFavorites, listProfileReviews } from "@/lib/profiles/queries";

export async function generateMetadata({ params }: PageProps<"/u/[username]">): Promise<Metadata> {
  await connection();
  const { username } = await params;
  const profile = await getProfileByUsername(username);
  if (!profile) return { title: "Perfil no encontrado | Modern RPG" };

  const name = profile.display_name ?? `@${profile.username}`;
  return {
    title: `${name} | Modern RPG`,
    description: profile.bio ?? `Perfil de ${name} en Modern RPG: reseñas y juegos favoritos.`,
    // Los perfiles son contenido libre de personas: no se indexan hasta tener moderación (Fase 5).
    robots: { index: false },
  };
}

export default function ProfilePage({ params }: PageProps<"/u/[username]">) {
  return (
    <div className="relative mx-auto w-full max-w-6xl overflow-x-clip px-4 py-10">
      <ArcaneBackdrop className="top-24 -right-48 w-[52rem]" />
      <Link href="/juegos" className="text-sm text-muted-foreground hover:text-foreground">
        ← Todos los juegos
      </Link>
      <Suspense fallback={<p className="mt-6 text-muted-foreground">Cargando perfil…</p>}>
        <ProfileContent params={params} />
      </Suspense>
    </div>
  );
}

async function ProfileContent({ params }: { params: PageProps<"/u/[username]">["params"] }) {
  await connection();
  const { username } = await params;
  const profile = await getProfileByUsername(username);
  if (!profile) notFound();

  const [user, favorites, reviews] = await Promise.all([
    getCurrentUser(),
    listFavorites(profile.id),
    listProfileReviews(profile.id),
  ]);

  return (
    <div className="mt-6">
      <ProfileHeader profile={profile} editHref={user?.id === profile.id ? "/perfil" : undefined} />
      <FavoritesGrid favorites={favorites} />
      <ProfileReviews reviews={reviews} />
    </div>
  );
}
