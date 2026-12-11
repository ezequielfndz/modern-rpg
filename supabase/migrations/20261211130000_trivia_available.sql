-- Qué modos de trivia se pueden jugar. Las preguntas no se leen con la API (llevan la respuesta), así que esta función
-- devuelve solo conteos: la mezcla si hay al menos 10 preguntas publicadas, y cada juego publicado con 10 o más.
-- Es pública (la portada de la trivia se ve sin sesión) y no devuelve enunciados ni respuestas.
create function public.trivia_available()
returns table (game_id uuid, slug text, title text, questions int)
language sql
stable
security definer
set search_path = ''
as $$
  select null::uuid, null::text, null::text, count(*)::int
  from public.trivia_questions
  where published
  having count(*) >= 10
  union all
  select g.id, g.slug, g.title, count(*)::int
  from public.trivia_questions q
  join public.games g on g.id = q.game_id
  where q.published and g.status = 'published'
  group by g.id, g.slug, g.title
  having count(*) >= 10;
$$;

revoke execute on function public.trivia_available() from public;
grant execute on function public.trivia_available() to anon, authenticated;
