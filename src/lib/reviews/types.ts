// Una reseña tal como se muestra en la página de un juego.
export type ReviewItem = {
  id: string;
  user_id: string;
  author: string | null;
  rating: number | null;
  body: string;
  created_at: string;
};
