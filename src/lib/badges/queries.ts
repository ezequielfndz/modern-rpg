import { createClient } from "@/lib/supabase/server";
import { DEFAULT_BACKGROUND, isBackgroundId } from "./backgrounds";
import type { Badge, Cosmetics, EarnedBadge } from "./types";

// El catálogo completo, en el orden de la estantería.
export async function listBadgeCatalog(): Promise<Badge[]> {
  const supabase = await createClient();
  const { data } = await supabase
    .from("badges")
    .select("slug, name, description, background, sort, manual")
    .order("sort", { ascending: true });

  return (data ?? []) as Badge[];
}

// Las insignias que ganó una persona.
export async function listUserBadges(userId: string): Promise<EarnedBadge[]> {
  const supabase = await createClient();
  const { data } = await supabase.from("user_badges").select("badge_slug, earned_at").eq("user_id", userId);

  return (data ?? []) as EarnedBadge[];
}

// Lo que la persona eligió para su perfil; si algo falta o es desconocido, vuelve al estándar.
export async function getCosmetics(userId: string): Promise<Cosmetics> {
  const supabase = await createClient();
  const { data } = await supabase.from("profiles").select("featured_badge, background").eq("id", userId).maybeSingle();

  const row = data as { featured_badge: string | null; background: string } | null;
  return {
    featured_badge: row?.featured_badge ?? null,
    background: isBackgroundId(row?.background) ? row.background : DEFAULT_BACKGROUND,
  };
}

// Reparte las insignias que correspondan. Es repetible y nunca rompe la página que la llama.
export async function awardBadges(): Promise<void> {
  try {
    const supabase = await createClient();
    await supabase.rpc("award_badges");
  } catch {
    // Una insignia que llega un rato después no vale una página caída.
  }
}
