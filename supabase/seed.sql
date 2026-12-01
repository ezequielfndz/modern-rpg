-- Juegos de ejemplo, marcados como provisorios (is_placeholder = true). El sitio los muestra
-- con la etiqueta "Ejemplo" y sin datos estructurados para buscadores.
-- Se cargan solos con `supabase db reset` (local). En la nube, pegar este archivo en el SQL Editor.
-- Si el slug ya existe, no se toca. Los textos y puntajes son de relleno: se reemplazan por reseñas reales.

insert into public.games
  (slug, title, studio, release_year, platforms, genres, review_body, rating, is_placeholder)
values
  ('baldurs-gate-3', 'Baldur''s Gate 3', 'Larian Studios', 2023,
   array['PC', 'PS5', 'Xbox Series'], array['CRPG', 'Fantasía'],
   'Reseña de ejemplo: este texto es provisorio y se reemplaza por una reseña real.', 9, true),
  ('chrono-trigger', 'Chrono Trigger', 'Square', 1995,
   array['SNES', 'PlayStation', 'Nintendo DS'], array['JRPG', 'Viajes en el tiempo'],
   'Reseña de ejemplo: este texto es provisorio y se reemplaza por una reseña real.', 9, true),
  ('the-witcher-3', 'The Witcher 3: Wild Hunt', 'CD Projekt Red', 2015,
   array['PC', 'PS4', 'Xbox One', 'Switch'], array['Action RPG', 'Mundo abierto'],
   'Reseña de ejemplo: este texto es provisorio y se reemplaza por una reseña real.', 8, true)
on conflict (slug) do nothing;
