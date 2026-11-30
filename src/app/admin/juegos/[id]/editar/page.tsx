import { notFound } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";
import { GameForm } from "@/components/games/game-form";
import { updateGame } from "@/lib/games/actions";
import type { GameRow } from "@/lib/games/types";
import { createClient } from "@/lib/supabase/server";

// El título se muestra al instante; el formulario espera los datos del juego.
export default function EditGamePage({ params }: PageProps<"/admin/juegos/[id]/editar">) {
  return (
    <>
      <h1 className="font-display text-3xl font-bold">Editar juego</h1>
      <div className="mt-8">
        <Suspense fallback={<p className="text-muted-foreground">Cargando juego…</p>}>
          <EditForm params={params} />
        </Suspense>
      </div>
    </>
  );
}

async function EditForm({ params }: { params: PageProps<"/admin/juegos/[id]/editar">["params"] }) {
  await connection();
  const { id } = await params;
  const supabase = await createClient();

  const { data, error } = await supabase
    .from("games")
    .select("id, slug, title, studio, release_year, platforms, genres, review_body, rating, cover_path")
    .eq("id", id)
    .maybeSingle();

  // Un id inexistente o mal formado cae acá.
  if (error || !data) notFound();
  const game = data as GameRow;

  const coverUrl = game.cover_path
    ? supabase.storage.from("covers").getPublicUrl(game.cover_path).data.publicUrl
    : null;

  return (
    <GameForm
      action={updateGame.bind(null, game.id)}
      submitLabel="Guardar cambios"
      game={game}
      coverUrl={coverUrl}
    />
  );
}
