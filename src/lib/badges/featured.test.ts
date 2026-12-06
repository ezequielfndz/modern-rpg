import { describe, expect, it } from "vitest";
import { pickFeatured } from "./featured";
import type { Badge, EarnedBadge } from "./types";

const b = (slug: string, sort: number): Badge => ({ slug, name: slug, description: "d", background: null, sort, manual: false });
const catalog = [b("primera_resena", 1), b("cronista", 2), b("pionero", 7)];
const earned = (...slugs: string[]): EarnedBadge[] => slugs.map((s) => ({ badge_slug: s, earned_at: "2026-12-01T00:00:00Z" }));

describe("pickFeatured", () => {
  it("sin insignias ganadas no hay nada que destacar", () => {
    expect(pickFeatured(catalog, [], null)).toBeNull();
    expect(pickFeatured(catalog, [], "pionero")).toBeNull();
  });

  it("usa la que la persona eligió si la tiene", () => {
    expect(pickFeatured(catalog, earned("primera_resena", "pionero"), "primera_resena")?.slug).toBe("primera_resena");
  });

  it("sin elección destaca la de mayor orden entre las ganadas", () => {
    expect(pickFeatured(catalog, earned("primera_resena", "cronista"), null)?.slug).toBe("cronista");
    expect(pickFeatured(catalog, earned("primera_resena", "pionero", "cronista"), null)?.slug).toBe("pionero");
  });

  it("si la elegida ya no es suya o no existe, usa la automática", () => {
    expect(pickFeatured(catalog, earned("primera_resena"), "pionero")?.slug).toBe("primera_resena");
    expect(pickFeatured(catalog, earned("primera_resena"), "fantasma")?.slug).toBe("primera_resena");
  });

  it("ignora insignias ganadas que ya no están en el catálogo", () => {
    expect(pickFeatured(catalog, earned("borrada"), null)).toBeNull();
  });
});
