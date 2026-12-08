import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { ThreadTags } from "./thread-meta";
import type { SuggestionStatus, ThreadSummary } from "@/lib/threads/types";

vi.mock("next/link", () => ({
  default: ({ href, children, ...rest }: { href: string; children: React.ReactNode }) => (
    <a href={href} {...rest}>
      {children}
    </a>
  ),
}));

const suggestion = (status: SuggestionStatus): ThreadSummary => ({
  id: "t1",
  kind: "sugerencia",
  category: null,
  status,
  title: "Una idea",
  spoiler: false,
  closed: false,
  hidden: false,
  created_at: "2026-12-05T12:00:00Z",
  last_activity_at: "2026-12-06T12:00:00Z",
  author: { username: "ana", display_name: "Ana" },
  game: null,
  reply_count: 0,
});

describe("ThreadTags de una sugerencia", () => {
  const cases: Array<[SuggestionStatus, string, string]> = [
    ["pendiente", "Pendiente", "○"],
    ["en_estudio", "En estudio", "◐"],
    ["hecha", "Hecha", "✓"],
    ["descartada", "Descartada", "✕"],
  ];

  it.each(cases)("%s se dice con texto y con un símbolo, no solo con color", (status, label, glyph) => {
    const html = renderToStaticMarkup(<ThreadTags thread={suggestion(status)} />);

    expect(html).toContain(label);
    expect(html).toContain(`<span aria-hidden="true">${glyph}</span>`);
  });

  it("cada estado tiene un aspecto distinto", () => {
    const looks = new Set(
      cases.map(([status]) => renderToStaticMarkup(<ThreadTags thread={suggestion(status)} />).match(/class="([^"]*)"/)?.[1]),
    );

    expect(looks.size).toBe(4);
  });
});
