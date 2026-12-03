import { beforeEach, describe, expect, it, vi } from "vitest";

const getCurrentUser = vi.fn();
const requireAdmin = vi.fn();
const createClient = vi.fn();

vi.mock("@/lib/auth/session", () => ({
  getCurrentUser: () => getCurrentUser(),
  requireAdmin: () => requireAdmin(),
}));
vi.mock("@/lib/supabase/server", () => ({ createClient: () => createClient() }));

import { listMyProposals, listPendingProposals } from "./queries";

beforeEach(() => vi.clearAllMocks());

function chainReturning(data: unknown) {
  const eqs: Array<[string, unknown]> = [];
  const order = vi.fn(async () => ({ data, error: null }));
  const chain = {
    eq: (c: string, v: unknown) => {
      eqs.push([c, v]);
      return chain;
    },
    order,
  };
  let columns = "";
  createClient.mockResolvedValue({
    from: () => ({
      select: (c: string) => {
        columns = c;
        return chain;
      },
    }),
  });
  return { eqs, order, columns: () => columns };
}

describe("listMyProposals", () => {
  it("sin sesión devuelve una lista vacía y no consulta", async () => {
    getCurrentUser.mockResolvedValue(null);

    expect(await listMyProposals()).toEqual([]);
    expect(createClient).not.toHaveBeenCalled();
  });

  it("pide solo las propuestas del usuario, de la más nueva a la más vieja", async () => {
    getCurrentUser.mockResolvedValue({ id: "u1", email: "a@b.c", role: "user" });
    const rows = [{ id: "g1", title: "A", status: "pending" }];
    const q = chainReturning(rows);

    expect(await listMyProposals()).toEqual(rows);
    expect(q.eqs).toContainEqual(["proposed_by", "u1"]);
    expect(q.eqs).toContainEqual(["from_community", true]);
    expect(q.order).toHaveBeenCalledWith("proposed_at", { ascending: false });
  });
});

describe("listPendingProposals", () => {
  it("exige ser admin", async () => {
    requireAdmin.mockRejectedValue(new Error("NEXT_NOT_FOUND"));

    await expect(listPendingProposals()).rejects.toThrow();
    expect(createClient).not.toHaveBeenCalled();
  });

  it("trae las pendientes de la comunidad, las más viejas primero, con quién las propuso", async () => {
    requireAdmin.mockResolvedValue({ id: "admin-1", email: "a@a.com", role: "admin" });
    const rows = [{ id: "g1", title: "A", proposer: { username: "ezequiel", display_name: "Eze" } }];
    const q = chainReturning(rows);

    expect(await listPendingProposals()).toEqual(rows);
    expect(q.eqs).toContainEqual(["from_community", true]);
    expect(q.eqs).toContainEqual(["status", "pending"]);
    expect(q.order).toHaveBeenCalledWith("proposed_at", { ascending: true });
    expect(q.columns()).toContain("proposer:profiles!proposed_by(username, display_name)");
  });
});
