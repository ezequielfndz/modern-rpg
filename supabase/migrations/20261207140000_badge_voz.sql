-- Fase 8: insignia «Voz de la comunidad» y su fondo «Taberna».
-- Se gana participando en las discusiones: una propia y cinco respuestas en las de otras personas.
-- award_badges() se vuelve a definir con la regla nueva (sigue siendo repetible y no quita nada).
insert into public.badges (slug, name, description, background, sort) values
  ('voz_comunidad', 'Voz de la comunidad', 'Abrí una discusión y respondé en las de otras personas cinco veces.', 'taberna', 9);

create or replace function public.award_badges()
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  -- Reseñas de juegos publicados: 1 y 5.
  insert into public.user_badges (user_id, badge_slug)
  select r.user_id, 'primera_resena'
  from public.reviews r
  join public.games g on g.id = r.game_id and g.status = 'published'
  group by r.user_id
  on conflict do nothing;

  insert into public.user_badges (user_id, badge_slug)
  select r.user_id, 'cronista'
  from public.reviews r
  join public.games g on g.id = r.game_id and g.status = 'published'
  group by r.user_id
  having count(*) >= 5
  on conflict do nothing;

  -- Juego propuesto y aprobado.
  insert into public.user_badges (user_id, badge_slug)
  select g.proposed_by, 'cartografia'
  from public.games g
  where g.from_community and g.status = 'published' and g.proposed_by is not null
  group by g.proposed_by
  on conflict do nothing;

  -- Un favorito en cada una de las cuatro categorías.
  insert into public.user_badges (user_id, badge_slug)
  select f.user_id, 'cuatro_estrellas'
  from public.favorite_games f
  group by f.user_id
  having count(distinct f.category) = 4
  on conflict do nothing;

  -- Semanas ganadas: 1 y 3.
  insert into public.user_badges (user_id, badge_slug)
  select r.user_id, 'resena_semana'
  from public.weekly_winners w
  join public.reviews r on r.id = w.review_id
  group by r.user_id
  on conflict do nothing;

  insert into public.user_badges (user_id, badge_slug)
  select r.user_id, 'leyenda_semanal'
  from public.weekly_winners w
  join public.reviews r on r.id = w.review_id
  group by r.user_id
  having count(distinct w.week_start) >= 3
  on conflict do nothing;

  -- Cuenta anterior al corte (hora de Argentina).
  insert into public.user_badges (user_id, badge_slug)
  select p.id, 'pionero'
  from public.profiles p
  where p.created_at < timestamptz '2027-01-01 00:00:00-03'
  on conflict do nothing;

  -- Voz de la comunidad: una discusión visible propia y 5 respuestas visibles en discusiones visibles de otras
  -- personas. No cuentan las sugerencias, lo oculto ni las respuestas en hilos propios (hablar solo no suma).
  insert into public.user_badges (user_id, badge_slug)
  select t.author_id, 'voz_comunidad'
  from public.threads t
  where t.kind = 'discusion'
    and not t.hidden
    and t.author_id in (
      select r.author_id
      from public.thread_replies r
      join public.threads rt on rt.id = r.thread_id
      where not r.hidden
        and rt.kind = 'discusion'
        and not rt.hidden
        and rt.author_id <> r.author_id
      group by r.author_id
      having count(*) >= 5
    )
  group by t.author_id
  on conflict do nothing;
end;
$$;

-- Quienes ya cumplen reciben la insignia al aplicar la migración.
select public.award_badges();
