import { GameForm } from "@/components/games/game-form";
import { createGame } from "@/lib/games/actions";

export default function NewGamePage() {
  return (
    <>
      <h1 className="font-display text-3xl font-bold">Agregar juego</h1>
      <div className="mt-8">
        <GameForm action={createGame} submitLabel="Crear juego" />
      </div>
    </>
  );
}
