import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";

// Enlace simple: así la prueba no depende del enrutador de Next.
vi.mock("next/link", () => ({
  default: ({ href, children, ...rest }: { href: string; children: React.ReactNode }) => (
    <a href={href} {...rest}>
      {children}
    </a>
  ),
}));

import { GameThreads } from "./game-threads";
import type { ThreadSummary } from "@/lib/threads/types";

const t = (id: string): ThreadSummary => ({
  id,
  kind: "discusion",
  category: "pregunta",
  status: null,
  title: `Hilo ${id}`,
  spoiler: false,
  closed: false,
  hidden: false,
  created_at: "2026-12-05T12:00:00Z",
  last_activity_at: "2026-12-06T12:00:00Z",
  author: { username: "ana", display_name: "Ana" },
  game: { slug: "elden-ring", title: "Elden Ring" },
  reply_count: 1,
});

describe("GameThreads", () => {
  it("sin discusiones invita a empezar y ofrece abrir una", () => {
    const html = renderToStaticMarkup(<GameThreads threads={[]} gameSlug="elden-ring" gameTitle="Elden Ring" />);

    expect(html).toMatch(/<h2[^>]*>Discusiones de este juego<\/h2>/);
    expect(html).toContain("Todavía no hay discusiones de este juego");
    expect(html).toContain('href="/discusiones/nuevo?juego=elden-ring"');
    expect(html).toContain("Abrir una discusión");
  });

  it("muestra las últimas discusiones, enlaza a todas y también ofrece abrir una", () => {
    const html = renderToStaticMarkup(<GameThreads threads={[t("a"), t("b")]} gameSlug="elden-ring" gameTitle="Elden Ring" />);

    expect(html).toContain("Hilo a");
    expect(html).toContain("Hilo b");
    expect(html).toContain('href="/discusiones?juego=elden-ring"');
    expect(html).toContain("Ver todas");
    expect(html).toContain('href="/discusiones/nuevo?juego=elden-ring"');
  });
});
