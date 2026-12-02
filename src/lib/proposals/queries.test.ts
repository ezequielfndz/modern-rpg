import { beforeEach, describe, expect, it, vi } from "vitest";

const getCurrentUser = vi.fn();
const createClient = vi.fn();

vi.mock("@/lib/auth/session", () => ({ getCurrentUser: () => getCurrentUser() }));
vi.mock("@/lib/supabase/server", () => ({ createClient: () => createClient() }));

import { listMyProposals } from "./queries";

beforeEach(() => vi.clearAllMocks());

describe("listMyProposals", () => {
  it("sin sesión devuelve una lista vacía y no consulta", async () => {
    getCurrentUser.mockResolvedValue(null);

    expect(await listMyProposals()).toEqual([]);
    expect(createClient).not.toHaveBeenCalled();
  });

  it("pide solo las propuestas del usuario, de la más nueva a la más vieja", async () => {
    getCurrentUser.mockResolvedValue({ id: "u1", email: "a@b.c", role: "user" });
    const rows = [{ id: "g1", title: "A", status: "pending" }];
    const order = vi.fn(async () => ({ data: rows, error: null }));
    const eqs: Array<[string, unknown]> = [];
    const chain = {
      eq: (c: string, v: unknown) => {
        eqs.push([c, v]);
        return chain;
      },
      order,
    };
    createClient.mockResolvedValue({ from: () => ({ select: () => chain }) });

    expect(await listMyProposals()).toEqual(rows);
    expect(eqs).toContainEqual(["proposed_by", "u1"]);
    expect(eqs).toContainEqual(["from_community", true]);
    expect(order).toHaveBeenCalledWith("proposed_at", { ascending: false });
  });
});
