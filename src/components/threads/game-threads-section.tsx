import { connection } from "next/server";
import { listGameThreads } from "@/lib/threads/queries";
import { GameThreads } from "./game-threads";

// Para la ficha del juego: lee las últimas discusiones (dentro de un Suspense).
export async function GameThreadsSection({ gameId, slug, title }: { gameId: string; slug: string; title: string }) {
  await connection();
  const threads = await listGameThreads(gameId, 3);
  return <GameThreads threads={threads} gameSlug={slug} gameTitle={title} />;
}
