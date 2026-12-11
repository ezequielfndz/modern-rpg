import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";

vi.mock("next/link", () => ({
  default: ({ href, children, ...rest }: { href: string; children: React.ReactNode }) => (
    <a href={href} {...rest}>
      {children}
    </a>
  ),
}));

import type { RunAnswer, RunSummary } from "@/lib/trivia/types";
import { RunResult } from "./run-result";

const answer = (extra: Partial<RunAnswer> = {}): RunAnswer => ({
  pos: 1,
  body: "¿Quién forjó el Anillo Único?",
  options: ["Sauron", "Saruman", "Elrond", "Gandalf"],
  correctPos: 0,
  chosen: 0,
  correct: true,
  points: 9,
  bonus: 5,
  streakBonus: 1,
  elapsedMs: 800,
  explanation: "Lo forjó en el Monte del Destino.",
  ...extra,
});

const summary = (answers: RunAnswer[], extra: Partial<RunSummary> = {}): RunSummary => ({
  id: "r1",
  score: 34,
  correctCount: 6,
  startedAt: "2026-12-10T20:00:00Z",
  finishedAt: "2026-12-10T20:03:00Z",
  answers,
  ...extra,
});

describe("RunResult", () => {
  const html = renderToStaticMarkup(
    <RunResult
      weeklyPlace={2}
      summary={summary([
        answer(),
        answer({ pos: 2, body: "¿Dónde?", chosen: 1, correct: false, points: 0, bonus: 0, streakBonus: 0, explanation: null }),
        answer({ pos: 3, body: "¿Cuándo?", chosen: null, correct: false, points: 0, bonus: 0, streakBonus: 0, explanation: null }),
      ])}
    />,
  );

  it("muestra el puntaje y los aciertos", () => {
    expect(html).toContain("34 puntos");
    expect(html).toContain("6 de 3 correctas");
  });

  it("dice en qué puesto está esta semana", () => {
    expect(html).toContain("puesto 2");
  });

  it("ofrece jugar de nuevo y ver los rankings", () => {
    expect(html).toMatch(/<a [^>]*href="\/trivia"[^>]*>Jugar de nuevo/);
    expect(html).toMatch(/<a [^>]*href="\/trivia#rankings"/);
  });

  it("detalla cada pregunta con sus puntos y el desglose", () => {
    expect(html).toContain("1. ¿Quién forjó el Anillo Único?");
    expect(html).toContain("Acertaste");
    expect(html).toContain("+9 puntos");
    expect(html).toContain("+3 por acertar, +5 por velocidad, +1 por racha");
    expect(html).toContain("Lo forjó en el Monte del Destino.");
  });

  it("una pregunta fallada muestra tu respuesta y la correcta", () => {
    expect(html).toContain("No acertaste");
    expect(html).toContain("Tu respuesta: B. Saruman");
    expect(html).toContain("Correcta: A. Sauron");
  });

  it("una pregunta sin respuesta lo dice", () => {
    expect(html).toContain("Sin respuesta");
  });

  it("fuera del top 20 lo avisa sin inventar un puesto", () => {
    const out = renderToStaticMarkup(<RunResult weeklyPlace={null} summary={summary([answer()])} />);
    expect(out).toContain("Todavía no estás entre los 20 primeros");
    expect(out).not.toContain("puesto");
  });
});
