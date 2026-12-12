import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";

vi.mock("next/navigation", () => ({ useRouter: () => ({ push: vi.fn(), refresh: vi.fn() }) }));

import type { AdminQuestionDetail } from "@/lib/trivia/admin";
import { QuestionForm } from "./question-form";

const games = [
  { id: "c1", title: "Baldur's Gate 3" },
  { id: "c2", title: "Chrono Trigger" },
];

const question: AdminQuestionDetail = {
  id: "q1",
  body: "¿Quién es el protagonista de Chrono Trigger?",
  options: ["Marle", "Frog", "Crono", "Lucca"],
  correct_index: 2,
  explanation: "El de pelo rojo.",
  game_id: "c2",
  published: false,
};

const render = (q?: AdminQuestionDetail) =>
  renderToStaticMarkup(<QuestionForm action={vi.fn()} submitLabel="Guardar" games={games} question={q} />);

describe("QuestionForm", () => {
  it("una pregunta nueva tiene todos los campos con su etiqueta", () => {
    const html = render();

    for (const id of ["body", "option_0", "option_1", "option_2", "option_3", "explanation", "game_id", "published"]) {
      expect(html).toContain(`for="${id}"`);
      expect(html).toContain(`id="${id}"`);
    }
    expect(html).toContain("Opción A");
    expect(html).toContain("Opción D");
    expect(html).toContain(">Guardar<");
  });

  it("una pregunta nueva empieza con la A como correcta, publicada y general", () => {
    const html = render();

    expect(html).toMatch(/<input[^>]*id="correct_0"[^>]*checked=""/);
    expect(html).not.toMatch(/<input[^>]*id="correct_1"[^>]*checked=""/);
    expect(html).toMatch(/<input[^>]*id="published"[^>]*checked=""/);
    expect(html).toContain("General (de ningún juego en particular)");
  });

  it("al editar carga los valores, la respuesta correcta, el juego y el borrador", () => {
    const html = render(question);

    expect(html).toContain("¿Quién es el protagonista de Chrono Trigger?");
    expect(html).toContain('value="Crono"');
    expect(html).toMatch(/<input[^>]*id="correct_2"[^>]*checked=""/);
    expect(html).not.toMatch(/<input[^>]*id="correct_0"[^>]*checked=""/);
    expect(html).toContain("El de pelo rojo.");
    expect(html).toMatch(/<option value="c2" selected="">Chrono Trigger<\/option>/);
    expect(html).not.toMatch(/<input[^>]*id="published"[^>]*checked=""/);
  });

  it("lista los juegos para elegir", () => {
    const html = render();

    expect(html).toContain("Baldur&#x27;s Gate 3");
    expect(html).toContain("Chrono Trigger");
  });

  it("cada círculo de respuesta correcta tiene un nombre accesible", () => {
    const html = render();

    expect(html).toContain('aria-label="La opción A es la correcta"');
    expect(html).toContain('aria-label="La opción D es la correcta"');
  });

  it("sin errores no marca ningún campo como inválido", () => {
    expect(render()).not.toMatch(/\saria-invalid="/);
  });

  it("limita el largo de los campos como la base", () => {
    const html = render();

    expect(html).toContain('maxLength="300"');
    expect(html).toContain('maxLength="120"');
    expect(html).toContain('maxLength="400"');
  });
});
