import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("@/lib/supabase/server", () => ({ createClient: vi.fn() }));
vi.mock("next/server", () => ({ connection: vi.fn(async () => {}) }));
vi.mock("next/navigation", () => ({
  redirect: vi.fn((url: string) => {
    throw new Error(`REDIRECT:${url}`);
  }),
  notFound: vi.fn(() => {
    throw new Error("NOT_FOUND");
  }),
}));

import { createClient } from "@/lib/supabase/server";
import { getCurrentUser, requireAdmin } from "./session";

// Cliente de Supabase falso: devuelve las claims y el rol que se le indiquen.
function fakeSupabase(opts: {
  claims: Record<string, unknown> | null;
  role?: string;
}) {
  return {
    auth: {
      getClaims: async () => ({
        data: opts.claims ? { claims: opts.claims } : null,
        error: null,
      }),
    },
    from: () => ({
      select: () => ({
        eq: () => ({
          single: async () => ({
            data: opts.role ? { role: opts.role } : null,
            error: null,
          }),
        }),
      }),
    }),
  };
}

function usarSupabase(opts: Parameters<typeof fakeSupabase>[0]) {
  vi.mocked(createClient).mockResolvedValue(fakeSupabase(opts) as never);
}

beforeEach(() => {
  vi.clearAllMocks();
});

describe("getCurrentUser", () => {
  it("devuelve null sin sesión", async () => {
    usarSupabase({ claims: null });
    expect(await getCurrentUser()).toBeNull();
  });

  it("trata como usuario común a quien no tiene perfil", async () => {
    usarSupabase({ claims: { sub: "u1", email: "u@test.local" } });
    expect(await getCurrentUser()).toEqual({
      id: "u1",
      email: "u@test.local",
      role: "user",
    });
  });
});

describe("requireAdmin", () => {
  it("redirige a /login sin sesión", async () => {
    usarSupabase({ claims: null });
    await expect(requireAdmin()).rejects.toThrow("REDIRECT:/login");
  });

  it("devuelve 404 para un usuario normal", async () => {
    usarSupabase({ claims: { sub: "u1", email: "u@test.local" }, role: "user" });
    await expect(requireAdmin()).rejects.toThrow("NOT_FOUND");
  });

  it("devuelve el usuario si es admin", async () => {
    usarSupabase({ claims: { sub: "a1", email: "a@test.local" }, role: "admin" });
    await expect(requireAdmin()).resolves.toEqual({
      id: "a1",
      email: "a@test.local",
      role: "admin",
    });
  });
});
