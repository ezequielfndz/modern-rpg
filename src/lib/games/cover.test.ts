import { describe, expect, it } from "vitest";
import { coverUrl } from "./cover";

describe("coverUrl", () => {
  it("devuelve null si el juego no tiene portada", () => {
    expect(coverUrl(null, "https://x.supabase.co")).toBeNull();
  });
  it("arma la URL pública del bucket covers", () => {
    expect(coverUrl("abc.webp", "https://x.supabase.co")).toBe(
      "https://x.supabase.co/storage/v1/object/public/covers/abc.webp",
    );
  });
});
