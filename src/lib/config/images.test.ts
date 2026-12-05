import { describe, expect, it } from "vitest";
import nextConfig from "../../../next.config";

const patterns = nextConfig.images?.remotePatterns ?? [];

describe("next.config: orígenes de imágenes permitidos", () => {
  it("acepta los avatares de GitHub", () => {
    expect(patterns).toContainEqual(expect.objectContaining({ hostname: "avatars.githubusercontent.com" }));
  });

  it("acepta los avatares de Google", () => {
    expect(patterns).toContainEqual(
      expect.objectContaining({ protocol: "https", hostname: "lh3.googleusercontent.com", pathname: "/a/**" }),
    );
  });
});
