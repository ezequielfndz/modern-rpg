import { BONUS_WINDOW_SECONDS, MAX_BONUS, TIME_LIMIT_SECONDS } from "./constants";
import type { AnswerResult } from "./types";

// Estados de una pregunta en pantalla.
//  asking: corre el tiempo y se puede elegir. waiting: se acabó el tiempo; se espera un momento antes de
//  pedirle a la base que cierre la pregunta (así no cuenta como una respuesta a tiempo).
//  submitting: se mandó la opción. answered: la base respondió. error: no se pudo responder.
export type PlayState =
  | { phase: "asking" }
  | { phase: "waiting" }
  | { phase: "submitting"; chosen: number | null }
  | { phase: "answered"; chosen: number | null; result: AnswerResult }
  | { phase: "error"; message: string; finished: boolean };

export type PlayEvent =
  | { type: "choose"; option: number }
  | { type: "expire" }
  | { type: "send" }
  | { type: "answered"; chosen: number | null; result: AnswerResult }
  | { type: "failed"; message: string; finished?: boolean };

export const INITIAL_STATE: PlayState = { phase: "asking" };

// Un evento que no corresponde al estado actual se ignora (por ejemplo, elegir dos veces).
export function playReducer(state: PlayState, event: PlayEvent): PlayState {
  switch (event.type) {
    case "choose":
      return state.phase === "asking" && event.option >= 0 && event.option <= 3
        ? { phase: "submitting", chosen: event.option }
        : state;
    case "expire":
      return state.phase === "asking" ? { phase: "waiting" } : state;
    case "send":
      return state.phase === "waiting" ? { phase: "submitting", chosen: null } : state;
    case "answered":
      return state.phase === "submitting" ? { phase: "answered", chosen: event.chosen, result: event.result } : state;
    case "failed":
      return state.phase === "submitting"
        ? { phase: "error", message: event.message, finished: event.finished ?? false }
        : state;
  }
}

// Porcentaje de la barra de tiempo que queda.
export function timerPercent(secondsLeft: number): number {
  return Math.min(100, Math.max(0, (secondsLeft / TIME_LIMIT_SECONDS) * 100));
}

// Dónde termina el tramo del bonus de velocidad, en el mismo porcentaje de la barra.
export const BONUS_MARK_PERCENT = ((TIME_LIMIT_SECONDS - BONUS_WINDOW_SECONDS) / TIME_LIMIT_SECONDS) * 100;

// El bonus de velocidad que daría responder ahora. Tiene que coincidir con la regla de la base.
export function liveBonus(secondsLeft: number): number {
  const elapsed = Math.min(TIME_LIMIT_SECONDS, Math.max(0, TIME_LIMIT_SECONDS - secondsLeft));
  return Math.max(0, MAX_BONUS - Math.floor(elapsed));
}

export function optionLabel(index: number): string {
  return "ABCD"[index] ?? "";
}

// Las teclas 1 a 4 eligen la opción A a D.
export function optionFromKey(key: string): number | null {
  return key >= "1" && key <= "4" && key.length === 1 ? Number(key) - 1 : null;
}

export type OptionStatus = "neutral" | "chosen" | "correct" | "wrong";

export function optionStatus(index: number, state: PlayState): OptionStatus {
  if (state.phase === "submitting") return state.chosen === index ? "chosen" : "neutral";
  if (state.phase !== "answered") return "neutral";
  if (index === state.result.correctOption) return "correct";
  if (index === state.chosen) return "wrong";
  return "neutral";
}

export function resultTitle(result: AnswerResult): string {
  if (result.timedOut) return "Se acabó el tiempo";
  return result.correct ? "¡Correcto!" : "Incorrecta";
}

// De dónde salen los puntos de una pregunta, en orden. Vacío si no sumó nada.
export function pointsBreakdown(parts: { correct: boolean; bonus: number; streakBonus: number }): string[] {
  if (!parts.correct) return [];
  const lines = ["+3 por acertar"];
  if (parts.bonus > 0) lines.push(`+${parts.bonus} por velocidad`);
  if (parts.streakBonus > 0) lines.push(`+${parts.streakBonus} por racha`);
  return lines;
}
