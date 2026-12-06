import type { Badge, EarnedBadge } from "./types";

// La insignia que se muestra al lado del nombre: la que la persona eligió (si la tiene) o,
// sin elección, la de mayor orden entre las ganadas, que es la más difícil de conseguir.
export function pickFeatured(catalog: Badge[], earned: EarnedBadge[], chosen: string | null): Badge | null {
  const owned = new Set(earned.map((e) => e.badge_slug));
  const mine = catalog.filter((b) => owned.has(b.slug));
  if (mine.length === 0) return null;

  const picked = chosen ? mine.find((b) => b.slug === chosen) : undefined;
  return picked ?? mine.reduce((top, b) => (b.sort > top.sort ? b : top));
}
