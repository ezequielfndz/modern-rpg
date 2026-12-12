import { DAILY_RUNS } from "./constants";
import type { Availability } from "./types";

// El nombre público de una persona en un ranking: nombre elegido, si no su @usuario.
export function rankingName(row: { displayName: string | null; username: string | null }): string {
  return row.displayName ?? (row.username ? `@${row.username}` : "Jugador");
}

export type ModeOption = { value: string; label: string };

// Los modos que se pueden elegir. La mezcla va con valor vacío; cada juego, con su identificador.
export function modeOptions(availability: Availability): ModeOption[] {
  const options: ModeOption[] = [];
  if (availability.mix) {
    options.push({ value: "", label: `Mezcla de todos los juegos (${availability.mixQuestions} preguntas)` });
  }
  for (const game of availability.games) {
    options.push({ value: game.id, label: `${game.title} (${game.questions} preguntas)` });
  }
  return options;
}

export function runsLeftText(left: number): string {
  return `Te ${left === 1 ? "queda" : "quedan"} ${left} de ${DAILY_RUNS} partidas hoy.`;
}
