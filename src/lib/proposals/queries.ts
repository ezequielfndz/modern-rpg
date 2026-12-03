import { getCurrentUser, requireAdmin } from "@/lib/auth/session";
import { createClient } from "@/lib/supabase/server";
import type { PendingProposal, Proposal } from "./types";

const COLUMNS =
  "id, slug, title, studio, release_year, platforms, genres, cover_path, status, rejection_reason, proposed_at";

// Las propuestas del usuario con sesión, de la más nueva a la más vieja.
export async function listMyProposals(): Promise<Proposal[]> {
  const user = await getCurrentUser();
  if (!user) return [];

  const supabase = await createClient();
  const { data } = await supabase
    .from("games")
    .select(COLUMNS)
    .eq("proposed_by", user.id)
    .eq("from_community", true)
    .order("proposed_at", { ascending: false });

  return (data ?? []) as Proposal[];
}

// La cola de moderación: solo admins, las más viejas primero.
export async function listPendingProposals(): Promise<PendingProposal[]> {
  await requireAdmin();

  const supabase = await createClient();
  const { data } = await supabase
    .from("games")
    .select(`${COLUMNS}, proposer:profiles!proposed_by(username, display_name)`)
    .eq("from_community", true)
    .eq("status", "pending")
    .order("proposed_at", { ascending: true });

  return (data ?? []) as unknown as PendingProposal[];
}
