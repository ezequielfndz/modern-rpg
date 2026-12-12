import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";

vi.mock("next/navigation", () => ({ useRouter: () => ({ refresh: vi.fn() }) }));
vi.mock("@/lib/trivia/admin-actions", () => ({ deleteQuestion: vi.fn() }));

import { DeleteQuestionButton } from "./delete-question-button";

describe("DeleteQuestionButton", () => {
  it("empieza con un botón «Borrar» que nombra la pregunta y sin pedir confirmación todavía", () => {
    const html = renderToStaticMarkup(<DeleteQuestionButton id="q1" label="¿Quién es Geralt?" />);

    expect(html).toContain(">Borrar<");
    expect(html).toContain('aria-label="Borrar la pregunta ¿Quién es Geralt?"');
    expect(html).not.toContain("Sí, borrar");
    expect(html).not.toContain("¿Borrar esta pregunta?");
  });
});
