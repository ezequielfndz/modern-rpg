import Image from "next/image";
import Link from "next/link";
import { coverUrl } from "@/lib/games/cover";
import { FAVORITE_CATEGORIES } from "@/lib/profiles/categories";
import type { FavoriteGame } from "@/lib/profiles/types";

// Un juego favorito por categoría. Las categorías sin elegir se muestran igual, para que
// la grilla no cambie de forma de un perfil a otro; sin ningún favorito se invita a elegir.
export function FavoritesGrid({
  favorites,
  coverBase,
}: {
  favorites: FavoriteGame[];
  coverBase?: string;
}) {
  return (
    <section aria-labelledby="favoritos" className="mt-10">
      <h2 id="favoritos" className="font-display text-2xl font-bold">
        Juegos favoritos
      </h2>

      {favorites.length === 0 ? (
        <p className="mt-3 text-muted-foreground">Todavía no eligió juegos favoritos.</p>
      ) : (
        <ul className="mt-4 grid grid-cols-2 gap-4 lg:grid-cols-4">
          {FAVORITE_CATEGORIES.map((category) => {
            const favorite = favorites.find((f) => f.category === category.id);
            const cover = favorite ? coverUrl(favorite.game.cover_path, coverBase) : null;

            return (
              <li key={category.id} className="glass relative flex flex-col overflow-hidden rounded-xl">
                <p className="px-4 pt-3 text-sm font-semibold uppercase tracking-[0.1em] text-primary">
                  {category.label}
                </p>
                {favorite ? (
                  <>
                    <div className="relative mx-4 mt-3 aspect-[3/4] overflow-hidden rounded-lg bg-muted">
                      {cover ? (
                        <Image
                          src={cover}
                          alt=""
                          fill
                          sizes="(min-width: 1024px) 20vw, 45vw"
                          className="object-cover"
                        />
                      ) : (
                        <div
                          aria-hidden="true"
                          className="flex h-full items-center justify-center font-display text-4xl text-muted-foreground"
                        >
                          {favorite.game.title.charAt(0)}
                        </div>
                      )}
                    </div>
                    <p className="p-4 font-bold leading-tight">
                      <Link
                        href={`/juegos/${favorite.game.slug}`}
                        className="outline-none after:absolute after:inset-0 hover:text-primary focus-visible:underline"
                      >
                        {favorite.game.title}
                      </Link>
                    </p>
                  </>
                ) : (
                  <p className="p-4 pt-3 text-muted-foreground">Sin elegir</p>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
