import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";
import { ArcaneBackdrop } from "@/components/decor/arcane-backdrop";
import { CosmeticsForm } from "@/components/badges/cosmetics-form";
import { FavoritesForm } from "@/components/profiles/favorites-form";
import { ProfileForm } from "@/components/profiles/profile-form";
import { getCurrentUser } from "@/lib/auth/session";
import { awardBadges, getCosmetics, listBadgeCatalog, listUserBadges } from "@/lib/badges/queries";
import { listGames } from "@/lib/games/queries";
import { getProfileById, listFavorites } from "@/lib/profiles/queries";
import type { CategoryId } from "@/lib/profiles/categories";

export const metadata: Metadata = {
  title: "Mi perfil | Modern RPG",
  robots: { index: false },
};

export default function EditProfilePage() {
  return (
    <div className="relative mx-auto w-full max-w-6xl overflow-x-clip px-4 py-10">
      <ArcaneBackdrop className="top-24 -right-48 w-[52rem]" />
      <Suspense fallback={<p className="text-muted-foreground">Cargando tu perfil…</p>}>
        <ProfileEditor />
      </Suspense>
    </div>
  );
}

// Lee la sesión, así que va dentro de un <Suspense>. Sin sesión lleva a /login y vuelve acá.
async function ProfileEditor() {
  await connection();
  const user = await getCurrentUser();
  if (!user) redirect(`/login?next=${encodeURIComponent("/perfil")}`);

  const profile = await getProfileById(user.id);
  if (!profile) {
    return (
      <p role="alert" className="text-muted-foreground">
        Todavía no encontramos tu perfil. Cerrá sesión, volvé a entrar e intentá de nuevo.
      </p>
    );
  }

  // Se reparten las insignias que correspondan antes de leerlas (repetible, nunca rompe la página).
  await awardBadges();
  const [favorites, games, catalog, earned, cosmetics] = await Promise.all([
    listFavorites(profile.id),
    listGames(),
    listBadgeCatalog(),
    listUserBadges(profile.id),
    getCosmetics(profile.id),
  ]);

  // listFavorites devuelve el juego por slug; el selector trabaja con ids.
  const current: Partial<Record<CategoryId, string>> = {};
  for (const favorite of favorites) {
    const game = games.find((g) => g.slug === favorite.game.slug);
    if (game) current[favorite.category] = game.id;
  }

  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="font-display text-3xl font-bold">Mi perfil</h1>
        <Link
          href={`/u/${profile.username}`}
          className="text-sm text-primary underline underline-offset-4"
        >
          Ver mi perfil
        </Link>
      </div>

      <div className="mt-6">
        <ProfileForm profile={profile} />
      </div>

      <h2 className="mt-10 font-display text-2xl font-bold">Juegos favoritos</h2>
      <p className="mt-2 text-muted-foreground">Elegí un juego por categoría. Se guarda al elegir.</p>
      <div className="mt-4">
        <FavoritesForm games={games.map((g) => ({ id: g.id, title: g.title }))} current={current} />
      </div>

      <h2 className="mt-10 font-display text-2xl font-bold">Insignias y fondo</h2>
      <p className="mt-2 text-muted-foreground">
        Elegí qué insignia se muestra al lado de tu nombre y el fondo de tu perfil. Se guarda al elegir.
      </p>
      <div className="mt-4">
        <CosmeticsForm catalog={catalog} earned={earned.map((e) => e.badge_slug)} current={cosmetics} />
      </div>
    </>
  );
}
