import { notFound } from "next/navigation";
import { GameForm } from "@/components/games/game-form";
import { updateGame } from "@/lib/games/actions";
import type { GameRow } from "@/lib/games/types";
import { createClient } from "@/lib/supabase/server";

export default async function EditGamePage({ params }: PageProps<"/admin/juegos/[id]/editar">) {
  const { id } = await params;
  const supabase = await createClient();

  const { data, error } = await supabase
    .from("games")
    .select("id, slug, title, studio, release_year, platforms, genres, review_body, rating, cover_path, from_community")
    .eq("id", id)
    .maybeSingle();

  // Un id inexistente o mal formado cae acá.
  if (error || !data) notFound();
  const game = data as GameRow;

  const coverUrl = game.cover_path
    ? supabase.storage.from("covers").getPublicUrl(game.cover_path).data.publicUrl
    : null;

  return (
    <>
      <h1 className="font-display text-3xl font-bold">Editar juego</h1>
      <div className="mt-8">
        <GameForm
          action={updateGame.bind(null, game.id)}
          submitLabel="Guardar cambios"
          game={game}
          coverUrl={coverUrl}
          optionalReview={game.from_community === true}
        />
      </div>
    </>
  );
}
