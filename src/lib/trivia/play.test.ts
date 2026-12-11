import { describe, expect, it } from "vitest";
import {
  BONUS_MARK_PERCENT,
  INITIAL_STATE,
  liveBonus,
  optionFromKey,
  optionLabel,
  optionStatus,
  playReducer,
  pointsBreakdown,
  resultTitle,
  timerPercent,
  type PlayState,
} from "./play";
import type { AnswerResult } from "./types";

const result = (extra: Partial<AnswerResult> = {}): AnswerResult => ({
  correct: true,
  correctOption: 2,
  points: 9,
  bonus: 5,
  streakBonus: 1,
  explanation: null,
  elapsedMs: 800,
  timedOut: false,
  finished: false,
  score: 15,
  ...extra,
});

describe("playReducer", () => {
  it("elegir una opción pasa a enviar", () => {
    expect(playReducer(INITIAL_STATE, { type: "choose", option: 1 })).toEqual({ phase: "submitting", chosen: 1 });
  });

  it("no se puede elegir dos veces ni una opción que no existe", () => {
    const submitting: PlayState = { phase: "submitting", chosen: 1 };
    expect(playReducer(submitting, { type: "choose", option: 2 })).toBe(submitting);
    expect(playReducer(INITIAL_STATE, { type: "choose", option: 4 })).toBe(INITIAL_STATE);
    expect(playReducer(INITIAL_STATE, { type: "choose", option: -1 })).toBe(INITIAL_STATE);
  });

  it("al acabarse el tiempo espera, y después envía sin opción", () => {
    const waiting = playReducer(INITIAL_STATE, { type: "expire" });
    expect(waiting).toEqual({ phase: "waiting" });
    expect(playReducer(waiting, { type: "send" })).toEqual({ phase: "submitting", chosen: null });
  });

  it("una vez enviada una opción, el tiempo ya no la vence", () => {
    const submitting: PlayState = { phase: "submitting", chosen: 0 };
    expect(playReducer(submitting, { type: "expire" })).toBe(submitting);
  });

  it("la respuesta de la base cierra la pregunta", () => {
    const submitting: PlayState = { phase: "submitting", chosen: 2 };
    expect(playReducer(submitting, { type: "answered", chosen: 2, result: result() })).toEqual({
      phase: "answered",
      chosen: 2,
      result: result(),
    });
  });

  it("una respuesta que llega sin haber enviado nada se ignora", () => {
    expect(playReducer(INITIAL_STATE, { type: "answered", chosen: 1, result: result() })).toBe(INITIAL_STATE);
  });

  it("un fallo muestra el mensaje y recuerda si la partida terminó", () => {
    const submitting: PlayState = { phase: "submitting", chosen: 2 };
    expect(playReducer(submitting, { type: "failed", message: "Esa partida ya terminó.", finished: true })).toEqual({
      phase: "error",
      message: "Esa partida ya terminó.",
      finished: true,
    });
    expect(playReducer(submitting, { type: "failed", message: "Error" })).toMatchObject({ finished: false });
  });
});

describe("el reloj", () => {
  it("la barra baja de 100 a 0 y nunca se sale", () => {
    expect(timerPercent(10)).toBe(100);
    expect(timerPercent(5)).toBe(50);
    expect(timerPercent(0)).toBe(0);
    expect(timerPercent(-3)).toBe(0);
    expect(timerPercent(14)).toBe(100);
  });

  it("la marca del bonus está a la mitad de la barra", () => {
    expect(BONUS_MARK_PERCENT).toBe(50);
  });

  it("el bonus de ahora sigue la regla de la base", () => {
    expect(liveBonus(10)).toBe(5);
    expect(liveBonus(9.5)).toBe(5);
    expect(liveBonus(9)).toBe(4);
    expect(liveBonus(7.5)).toBe(3);
    expect(liveBonus(5.5)).toBe(1);
    expect(liveBonus(5)).toBe(0);
    expect(liveBonus(2)).toBe(0);
    expect(liveBonus(0)).toBe(0);
  });
});

describe("opciones", () => {
  it("se rotulan de la A a la D", () => {
    expect([0, 1, 2, 3].map(optionLabel)).toEqual(["A", "B", "C", "D"]);
  });

  it("las teclas 1 a 4 eligen y las demás no", () => {
    expect(["1", "2", "3", "4"].map(optionFromKey)).toEqual([0, 1, 2, 3]);
    for (const key of ["0", "5", "a", "Enter", "10", ""]) expect(optionFromKey(key)).toBeNull();
  });

  it("marca la elegida mientras se envía", () => {
    const state: PlayState = { phase: "submitting", chosen: 1 };
    expect([0, 1, 2, 3].map((i) => optionStatus(i, state))).toEqual(["neutral", "chosen", "neutral", "neutral"]);
  });

  it("al responder marca la correcta y, si te equivocaste, la tuya", () => {
    const wrong: PlayState = { phase: "answered", chosen: 0, result: result({ correct: false, correctOption: 2 }) };
    expect([0, 1, 2, 3].map((i) => optionStatus(i, wrong))).toEqual(["wrong", "neutral", "correct", "neutral"]);

    const right: PlayState = { phase: "answered", chosen: 2, result: result() };
    expect([0, 1, 2, 3].map((i) => optionStatus(i, right))).toEqual(["neutral", "neutral", "correct", "neutral"]);
  });

  it("sin haber elegido (tiempo agotado) solo marca la correcta", () => {
    const timeout: PlayState = {
      phase: "answered",
      chosen: null,
      result: result({ correct: false, timedOut: true, correctOption: 3, points: 0 }),
    };
    expect([0, 1, 2, 3].map((i) => optionStatus(i, timeout))).toEqual(["neutral", "neutral", "neutral", "correct"]);
  });

  it("antes de responder no marca nada", () => {
    expect([0, 1, 2, 3].map((i) => optionStatus(i, INITIAL_STATE))).toEqual(["neutral", "neutral", "neutral", "neutral"]);
  });
});

describe("textos del resultado", () => {
  it("el título distingue acierto, error y tiempo agotado", () => {
    expect(resultTitle(result())).toBe("¡Correcto!");
    expect(resultTitle(result({ correct: false, points: 0 }))).toBe("Incorrecta");
    expect(resultTitle(result({ correct: false, timedOut: true, points: 0 }))).toBe("Se acabó el tiempo");
  });

  it("el desglose lista solo lo que sumó", () => {
    expect(pointsBreakdown({ correct: true, bonus: 5, streakBonus: 1 })).toEqual([
      "+3 por acertar",
      "+5 por velocidad",
      "+1 por racha",
    ]);
    expect(pointsBreakdown({ correct: true, bonus: 0, streakBonus: 0 })).toEqual(["+3 por acertar"]);
    expect(pointsBreakdown({ correct: false, bonus: 0, streakBonus: 0 })).toEqual([]);
  });
});
