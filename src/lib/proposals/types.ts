export type ProposalStatus = "pending" | "published" | "rejected";

// Una propuesta del usuario, tal como la ve en /aportes.
export type Proposal = {
  id: string;
  slug: string;
  title: string;
  studio: string;
  release_year: number;
  platforms: string[];
  genres: string[];
  cover_path: string | null;
  status: ProposalStatus;
  rejection_reason: string | null;
  proposed_at: string;
};

// Una propuesta en la cola de moderación, con quién la hizo (null si borró su cuenta).
export type PendingProposal = Proposal & {
  proposer: { username: string; display_name: string | null } | null;
};

// Resultado de proposeGame y updateProposal (ver actions.ts).
export type ProposalResult =
  | { ok: true; slug: string }
  | { ok: false; errors: Record<string, string[]> };
