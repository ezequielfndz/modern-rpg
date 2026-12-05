export type Badge = {
  slug: string;
  name: string;
  description: string;
  // Fondo que desbloquea (null si no desbloquea ninguno).
  background: string | null;
  sort: number;
  // true = la da el administrador a mano; no la calcula award_badges().
  manual: boolean;
};

export type EarnedBadge = { badge_slug: string; earned_at: string };

export type Cosmetics = { featured_badge: string | null; background: string };

export type CosmeticsResult = { ok: true } | { ok: false; error: string };
