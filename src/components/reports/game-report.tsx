import Link from "next/link";
import { connection } from "next/server";
import { getCurrentUser } from "@/lib/auth/session";
import { ReportButton } from "./report-button";

// Reportar un juego. Lee la sesión, así que se usa dentro de un <Suspense>.
export async function GameReport({ gameId, slug }: { gameId: string; slug: string }) {
  await connection();
  const user = await getCurrentUser();

  if (!user) {
    return (
      <Link
        href={`/login?next=${encodeURIComponent(`/juegos/${slug}`)}`}
        className="text-sm text-muted-foreground underline underline-offset-4 hover:text-foreground"
      >
        Iniciar sesión para reportar
      </Link>
    );
  }
  return <ReportButton targetType="game" targetId={gameId} label="Reportar este juego" />;
}
