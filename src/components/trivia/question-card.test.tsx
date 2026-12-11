import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import type { PlayState } from "@/lib/trivia/play";
import type { AnswerResult, TriviaQuestion } from "@/lib/trivia/types";
import { QuestionCard } from "./question-card";

const question: TriviaQuestion = {
  pos: 3,
  total: 10,
  body: "¿Quién forjó el Anillo Único?",
  options: ["Sauron", "Saruman", "Elrond", "Gandalf"],
  secondsLeft: 10,
};

const result = (extra: Partial<AnswerResult> = {}): AnswerResult => ({
  correct: true,
  correctOption: 0,
  points: 9,
  bonus: 5,
  streakBonus: 1,
  explanation: "Lo forjó en el Monte del Destino.",
  elapsedMs: 800,
  timedOut: false,
  finished: false,
  score: 15,
  ...extra,
});

function render(state: PlayState, secondsLeft = 10, q = question) {
  return renderToStaticMarkup(
    <QuestionCard question={q} state={state} secondsLeft={secondsLeft} onChoose={vi.fn()} onNext={vi.fn()} />,
  );
}

describe("QuestionCard mientras se responde", () => {
  const html = render({ phase: "asking" }, 10);

  it("muestra el número de pregunta, el enunciado y las cuatro opciones rotuladas", () => {
    expect(html).toContain("Pregunta 3 de 10");
    expect(html).toContain("¿Quién forjó el Anillo Único?");
    for (const text of ["Sauron", "Saruman", "Elrond", "Gandalf"]) expect(html).toContain(text);
    for (const label of [">A<", ">B<", ">C<", ">D<"]) expect(html).toContain(label);
  });

  it("las opciones se pueden tocar y avisan de las teclas", () => {
    expect(html).not.toMatch(/\sdisabled=""/);
    expect(html).toContain('aria-keyshortcuts="1"');
    expect(html).toContain("teclas 1 a 4");
  });

  it("muestra el tiempo y el bonus de velocidad de ese momento", () => {
    expect(html).toContain("Tiempo: 10 s");
    expect(html).toContain("Bonus de velocidad ahora: +5");
    expect(render({ phase: "asking" }, 7)).toContain("Bonus de velocidad ahora: +2");
  });

  it("pasados 5 segundos ya no hay bonus", () => {
    expect(render({ phase: "asking" }, 4)).toContain("Sin bonus de velocidad");
  });

  it("la barra de tiempo no se anuncia a los lectores de pantalla", () => {
    expect(html).toContain('aria-hidden="true"');
    expect(render({ phase: "asking" }, 5)).toContain("width:50%");
  });
});

describe("QuestionCard después de elegir", () => {
  it("al enviar bloquea las opciones y avisa", () => {
    const html = render({ phase: "submitting", chosen: 1 });
    expect(html).toMatch(/\sdisabled=""/);
    expect(html).toContain("Enviando respuesta");
    expect(html).toContain("Elegida");
  });

  it("al acabarse el tiempo avisa y bloquea", () => {
    const html = render({ phase: "waiting" }, 0);
    expect(html).toContain("Se acabó el tiempo");
    expect(html).toMatch(/\sdisabled=""/);
  });

  it("un acierto muestra los puntos, su desglose, la explicación y 'Siguiente'", () => {
    const html = render({ phase: "answered", chosen: 0, result: result() }, 9);
    expect(html).toContain("¡Correcto!");
    expect(html).toContain("+9 puntos");
    expect(html).toContain("+3 por acertar");
    expect(html).toContain("+5 por velocidad");
    expect(html).toContain("+1 por racha");
    expect(html).toContain("Total: 15");
    expect(html).toContain("Lo forjó en el Monte del Destino.");
    expect(html).toContain("Siguiente");
    expect(html).toContain("Correcta");
  });

  it("un error marca tu respuesta y la correcta con texto, no solo con color", () => {
    const html = render({
      phase: "answered",
      chosen: 1,
      result: result({ correct: false, correctOption: 0, points: 0, bonus: 0, streakBonus: 0 }),
    });
    expect(html).toContain("Incorrecta");
    expect(html).toContain("0 puntos");
    expect(html).toContain("Tu respuesta");
    expect(html).toContain("Correcta");
    expect(html).not.toContain("por acertar");
  });

  it("si se acabó el tiempo no hay respuesta propia marcada", () => {
    const html = render({
      phase: "answered",
      chosen: null,
      result: result({ correct: false, timedOut: true, points: 0, bonus: 0, streakBonus: 0 }),
    });
    expect(html).toContain("Se acabó el tiempo");
    expect(html).not.toContain("Tu respuesta");
  });

  it("la última pregunta lleva al resultado", () => {
    const html = render({ phase: "answered", chosen: 0, result: result({ finished: true }) });
    expect(html).toContain("Ver el resultado");
    expect(html).not.toContain("Siguiente");
  });

  it("el aviso se anuncia en una región en vivo", () => {
    expect(render({ phase: "asking" })).toContain('aria-live="polite"');
  });

  it("un error de la base se muestra como alerta con una salida", () => {
    const html = render({ phase: "error", message: "Esa pregunta todavía no salió o ya se respondió.", finished: false });
    expect(html).toContain('role="alert"');
    expect(html).toContain("Esa pregunta todavía no salió o ya se respondió.");
    expect(html).toContain("Recargar la pregunta");
  });

  it("si el error es que la partida ya terminó, ofrece ver el resultado", () => {
    expect(render({ phase: "error", message: "Esa partida ya terminó.", finished: true })).toContain("Ver el resultado");
  });
});
