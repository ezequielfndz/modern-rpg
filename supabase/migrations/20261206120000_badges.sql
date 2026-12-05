-- Fase 7: insignias y personalización del perfil.
-- Las insignias se guardan (son logros: si después se borra una reseña, la insignia queda).
-- award_badges() las calcula a partir de los datos existentes y es repetible. Los fondos viven en el
-- código; acá solo se guarda el identificador y qué insignia lo desbloquea.

create table public.badges (
  slug text primary key,
  name text not null,
  description text not null,
  -- Fondo del perfil que desbloquea esta insignia (identificador que conoce el código).
  background text unique,
  sort int not null unique
);

insert into public.badges (slug, name, description, background, sort) values
  ('primera_resena', 'Primera reseña', 'Publicá tu primera reseña.', 'brasas', 1),
  ('cronista', 'Cronista', 'Publicá 5 reseñas.', 'bosque', 2),
  ('cartografia', 'Cartografía', 'Que se apruebe un juego que propusiste.', 'mapa_estelar', 3),
  ('cuatro_estrellas', 'Cuatro estrellas', 'Elegí un juego favorito en las cuatro categorías.', 'vitral', 4),
  ('resena_semana', 'Reseña de la semana', 'Ganá una semana con tu reseña.', 'corona', 5),
  ('leyenda_semanal', 'Leyenda semanal', 'Ganá tres semanas con tus reseñas.', 'aurora', 6),
  ('pionero', 'Pionero', 'Tu cuenta es anterior al 1 de enero de 2027.', 'pergamino_dorado', 7);

create table public.user_badges (
  user_id uuid not null references public.profiles (id) on delete cascade,
  badge_slug text not null references public.badges (slug) on delete cascade,
  earned_at timestamptz not null default now(),
  primary key (user_id, badge_slug)
);

create index user_badges_badge_slug_idx on public.user_badges (badge_slug);

alter table public.badges enable row level security;
alter table public.user_badges enable row level security;

-- Catálogo e insignias ganadas: públicos (se ven en los perfiles). Nadie escribe desde el cliente.
create policy "badges_select_all" on public.badges for select to anon, authenticated using (true);
create policy "user_badges_select_all" on public.user_badges for select to anon, authenticated using (true);

revoke all on public.badges from anon, authenticated;
revoke all on public.user_badges from anon, authenticated;
grant select on public.badges to anon, authenticated;
grant select on public.user_badges to anon, authenticated;

-- ---------------------------------------------------------------------------
-- Lo que cada persona elige para su perfil
-- ---------------------------------------------------------------------------
alter table public.profiles
  add column featured_badge text references public.badges (slug) on delete set null,
  add column background text not null default 'pergamino';

grant update (featured_badge, background) on public.profiles to authenticated;

-- Solo se puede destacar una insignia ganada y usar un fondo desbloqueado ('pergamino' es de todos).
--   BD001 = esa insignia no es tuya, BD002 = fondo bloqueado o inexistente
create function public.profiles_check_cosmetics()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if new.featured_badge is not null
     and new.featured_badge is distinct from old.featured_badge
     and not exists (
       select 1 from public.user_badges ub
       where ub.user_id = new.id and ub.badge_slug = new.featured_badge
     ) then
    raise exception 'Esa insignia todavía no es tuya' using errcode = 'BD001';
  end if;

  if new.background is distinct from old.background
     and new.background <> 'pergamino'
     and not exists (
       select 1
       from public.badges b
       join public.user_badges ub on ub.badge_slug = b.slug
       where b.background = new.background and ub.user_id = new.id
     ) then
    raise exception 'Ese fondo está bloqueado' using errcode = 'BD002';
  end if;

  return new;
end;
$$;

create trigger profiles_check_cosmetics_before_update
  before update of featured_badge, background on public.profiles
  for each row execute function public.profiles_check_cosmetics();

-- ---------------------------------------------------------------------------
-- Otorgar insignias. Repetible: no cambia nada si ya están. No quita ninguna.
-- Cualquiera puede ejecutarla porque solo deriva de datos que ya existen.
-- ---------------------------------------------------------------------------
create function public.award_badges()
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
end;
$$;

grant execute on function public.award_badges() to anon, authenticated;

-- Quienes ya cumplen reciben su insignia al aplicar la migración.
select public.award_badges();
