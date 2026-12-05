// Resultado de castVote.
export type VoteResult = { ok: true } | { ok: false; error: string };

// Una reseña con su autor y su juego, tal como se muestra en las listas de la semana.
export type Candidate = {
  id: string;
  user_id: string;
  body: string;
  rating: number | null;
  created_at: string;
  author: { username: string } | null;
  game: { slug: string; title: string } | null;
};

// La reseña ganadora de una semana ya terminada. week_start es el lunes (AAAA-MM-DD).
export type Winner = {
  week_start: string;
  vote_count: number;
  review: Candidate;
};
