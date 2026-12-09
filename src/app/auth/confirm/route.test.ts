import type { NextRequest } from "next/server";
import { beforeEach, describe, expect, it, vi } from "vitest";

const verifyOtp = vi.fn();

vi.mock("@/lib/supabase/server", () => ({
  createClient: async () => ({ auth: { verifyOtp } }),
}));

import { GET } from "./route";

async function call(query: string) {
  const request = { nextUrl: new URL(`http://localhost:3000/auth/confirm?${query}`) } as unknown as NextRequest;
  const response = await GET(request);
  const location = new URL(response.headers.get("location") ?? "");
  return { origin: location.origin, destination: location.pathname + location.search };
}

beforeEach(() => {
  verifyOtp.mockClear();
  verifyOtp.mockResolvedValue({ error: null });
});

describe("GET /auth/confirm", () => {
  it("confirma el registro y vuelve a la página pedida", async () => {
    const result = await call("token_hash=abc&type=email&next=%2Fperfil");

    expect(verifyOtp).toHaveBeenCalledWith({ type: "email", token_hash: "abc" });
    expect(result).toEqual({ origin: "http://localhost:3000", destination: "/perfil" });
  });

  it("sin next vuelve al inicio", async () => {
    expect((await call("token_hash=abc&type=email")).destination).toBe("/");
  });

  it("la recuperación va a /restablecer, sin importar next", async () => {
    const result = await call("token_hash=abc&type=recovery&next=%2Fperfil");

    expect(verifyOtp).toHaveBeenCalledWith({ type: "recovery", token_hash: "abc" });
    expect(result.destination).toBe("/restablecer");
  });

  it("no sigue un next que apunte a otro sitio", async () => {
    expect((await call("token_hash=abc&type=email&next=%2F%2Fevil.com")).destination).toBe("/");
    const absolute = await call("token_hash=abc&type=email&next=https%3A%2F%2Fevil.com");
    expect(absolute).toEqual({ origin: "http://localhost:3000", destination: "/" });
  });

  it("rechaza tipos que no son de confirmación o de recuperación, sin tocar Supabase", async () => {
    for (const type of ["magiclink", "invite", "email_change", ""]) {
      expect((await call(`token_hash=abc&type=${type}`)).destination).toBe("/login?error=enlace");
    }
    expect((await call("token_hash=abc")).destination).toBe("/login?error=enlace");
    expect(verifyOtp).not.toHaveBeenCalled();
  });

  it("sin token_hash manda al login con el aviso del enlace", async () => {
    expect((await call("type=email")).destination).toBe("/login?error=enlace");
    expect(verifyOtp).not.toHaveBeenCalled();
  });

  it("un token vencido o usado manda al login con el aviso del enlace", async () => {
    verifyOtp.mockResolvedValue({ error: { code: "otp_expired", message: "Token has expired or is invalid" } });

    expect((await call("token_hash=abc&type=email")).destination).toBe("/login?error=enlace");
  });

  it("si Supabase falla con una excepción, no hay error 500", async () => {
    verifyOtp.mockRejectedValue(new Error("network"));

    expect((await call("token_hash=abc&type=recovery")).destination).toBe("/login?error=enlace");
  });
});
