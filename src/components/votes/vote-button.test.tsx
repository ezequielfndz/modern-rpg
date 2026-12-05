import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";

vi.mock("next/navigation", () => ({ useRouter: () => ({ refresh: vi.fn() }) }));
vi.mock("@/lib/votes/actions", () => ({ castVote: vi.fn() }));

import { VoteButton } from "./vote-button";

describe("VoteButton", () => {
  it("empieza con un botón 'Votar esta reseña', sin pedir confirmación todavía", () => {
    const html = renderToStaticMarkup(<VoteButton reviewId="r1" />);

    expect(html).toContain("Votar esta reseña");
    expect(html).not.toContain("Sí, votar");
    expect(html).not.toContain("definitivo");
  });
});
