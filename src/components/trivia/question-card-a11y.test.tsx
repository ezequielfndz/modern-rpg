import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import type { PlayState } from "@/lib/trivia/play";
import type { TriviaQuestion } from "@/lib/trivia/types";
import { QuestionCard } from "./question-card";

const question: TriviaQuestion = {
  pos: 4,
  total: 10,
  body: "¿Qué estudio hizo Disco Elysium?",
  options: ["ZA/UM", "inXile", "Obsidian", "Paradox"],
  secondsLeft: 10,
};

function render(state: PlayState, secondsLeft = 10) {
  return renderToStaticMarkup(
    <QuestionCard question={question} state={state} secondsLeft={secondsLeft} onChoose={vi.fn()} onNext={vi.fn()} />,
  );
}

describe("QuestionCard: accesibilidad", () => {
  it("el enunciado se puede enfocar por código (tabindex -1) para leerlo al cambiar de pregunta", () => {
    const html = render({ phase: "asking" });

    expect(html).toMatch(/<h1[^>]*id="pregunta"[^>]*tabindex="-1"|<h1[^>]*tabindex="-1"[^>]*id="pregunta"/);
  });

  it("el enunciado enfocado no dibuja un recuadro de foco (no es un control)", () => {
    expect(render({ phase: "asking" })).toMatch(/<h1[^>]*class="[^"]*focus:outline-none/);
  });

  it("avisa en texto oculto cuánto tiempo hay para responder", () => {
    const html = render({ phase: "asking" });

    expect(html).toMatch(/<p class="sr-only">Tenés 10 segundos para responder\.<\/p>/);
  });

  it("el aviso usa el tiempo con el que llegó la pregunta, no el reloj que va bajando", () => {
    const html = render({ phase: "asking" }, 3.2);

    expect(html).toContain("Tenés 10 segundos para responder.");
    expect(html).not.toContain("Tenés 4 segundos");
  });

  it("el enunciado sigue siendo el único h1", () => {
    expect(render({ phase: "asking" }).match(/<h1\b/g)).toHaveLength(1);
  });
});
