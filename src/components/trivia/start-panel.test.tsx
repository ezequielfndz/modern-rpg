import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";

const linkProps = vi.fn();
vi.mock("next/link", () => ({
  default: (props: { href: string; children: React.ReactNode; prefetch?: boolean }) => {
    linkProps(props);
    return <a href={props.href}>{props.children}</a>;
  },
}));
vi.mock("next/navigation", () => ({ useRouter: () => ({ push: vi.fn() }) }));
vi.mock("@/lib/trivia/actions", () => ({ startRun: vi.fn() }));

import type { Availability } from "@/lib/trivia/types";
import { StartPanel } from "./start-panel";

const availability: Availability = {
  mix: true,
  mixQuestions: 35,
  games: [{ id: "c1", slug: "juego-1", title: "Uno", questions: 10 }],
};

describe("StartPanel", () => {
  it("con partidas disponibles ofrece elegir el modo y jugar", () => {
    const html = renderToStaticMarkup(<StartPanel availability={availability} runsLeft={3} activeRunId={null} />);

    expect(html).toContain("Modo de juego");
    expect(html).toContain("Mezcla de todos los juegos (35 preguntas)");
    expect(html).toContain("Uno (10 preguntas)");
    expect(html).toContain("Te quedan 3 de 3 partidas hoy.");
    expect(html).toMatch(/<button[^>]*type="submit"[^>]*>Jugar<\/button>/);
    expect(html).not.toMatch(/\sdisabled=""/);
  });

  it("el selector tiene su etiqueta asociada", () => {
    const html = renderToStaticMarkup(<StartPanel availability={availability} runsLeft={2} activeRunId={null} />);

    expect(html).toContain('for="modo"');
    expect(html).toContain('id="modo"');
  });

  it("con una partida en curso ofrece retomarla, sin pre-cargar la pregunta", () => {
    const html = renderToStaticMarkup(<StartPanel availability={availability} runsLeft={2} activeRunId="r1" />);

    expect(html).toContain("Tenés una partida en curso.");
    expect(html).toMatch(/<a href="\/trivia\/jugar\/r1">Retomar la partida<\/a>/);
    expect(html).not.toContain("Modo de juego");
    expect(linkProps).toHaveBeenCalledWith(expect.objectContaining({ href: "/trivia/jugar/r1", prefetch: false }));
  });

  it("sin partidas por hoy lo explica y no deja jugar", () => {
    const html = renderToStaticMarkup(<StartPanel availability={availability} runsLeft={0} activeRunId={null} />);

    expect(html).toContain("Ya jugaste las 3 partidas de hoy.");
    expect(html).not.toContain("Jugar</button>");
  });

  it("sin preguntas suficientes lo explica", () => {
    const html = renderToStaticMarkup(
      <StartPanel availability={{ mix: false, mixQuestions: 0, games: [] }} runsLeft={3} activeRunId={null} />,
    );

    expect(html).toContain("Todavía no hay suficientes preguntas");
    expect(html).not.toContain("Modo de juego");
  });

  it("una partida en curso tiene prioridad sobre el tope diario", () => {
    const html = renderToStaticMarkup(<StartPanel availability={availability} runsLeft={0} activeRunId="r1" />);

    expect(html).toContain("Retomar la partida");
  });
});
