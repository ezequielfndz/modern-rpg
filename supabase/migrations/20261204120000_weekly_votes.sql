-- Reseña de la semana: votos y ganadoras.
-- Semana = lunes a domingo, en hora de Argentina. El voto es definitivo (no se cambia ni se quita).
-- La ganadora no se guarda: se calcula a partir de los votos de las semanas ya cerradas. Así, si la
-- reseña ganadora se borra (sus votos se borran con ella), gana sola la segunda más votada.

-- Lunes de la semana argentina a la que pertenece un instante.
create function public.week_start(ts timestamptz)
returns date
language sql
stable
set search_path = ''
as $$
  select date_trunc('week', ts at time zone 'America/Argentina/Buenos_Aires')::date;
$$;

grant execute on function public.week_start(timestamptz) to anon, authenticated;

create table public.review_votes (
  id uuid primary key default gen_random_uuid(),
  voter_id uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  review_id uuid not null references public.reviews (id) on delete cascade,
  week_start date not null default public.week_start(now()),
  created_at timestamptz not null default now(),
  constraint review_votes_one_per_voter_and_week unique (voter_id, week_start)
);

create index review_votes_review_id_idx on public.review_votes (review_id);

-- Reglas de votación. Se exigen acá y no solo en la interfaz:
--   RV001 = no se puede votar la propia reseña
--   RV002 = solo compiten las reseñas escritas esta semana
--   RV003 = la reseña no existe o su juego no está publicado
create function public.review_votes_check()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_review public.reviews;
begin
  select r.* into v_review
  from public.reviews r
  join public.games g on g.id = r.game_id and g.status = 'published'
  where r.id = new.review_id;

  if not found then
    raise exception 'Esa reseña no compite' using errcode = 'RV003';
  end if;

  if v_review.user_id = new.voter_id then
    raise exception 'No podés votar tu propia reseña' using errcode = 'RV001';
  end if;

  new.week_start := public.week_start(now());

  if public.week_start(v_review.created_at) <> new.week_start then
    raise exception 'Esa reseña es de otra semana' using errcode = 'RV002';
  end if;

  return new;
end;
$$;

create trigger review_votes_check_before_insert
  before insert on public.review_votes
  for each row execute function public.review_votes_check();

alter table public.review_votes enable row level security;

-- Cada persona ve solo su voto; nadie ve los de otras personas (ni el admin).
create policy "review_votes_select_own"
  on public.review_votes for select
  to authenticated
  using (voter_id = (select auth.uid()));

create policy "review_votes_insert_own"
  on public.review_votes for insert
  to authenticated
  with check (voter_id = (select auth.uid()));

-- Desde el cliente solo se manda la reseña. No hay update ni delete: el voto es definitivo.
revoke all on public.review_votes from anon, authenticated;
grant select on public.review_votes to authenticated;
grant insert (review_id) on public.review_votes to authenticated;

-- Ganadora de cada semana ya terminada. Se ejecuta con los permisos de quien creó la vista
-- (no "security_invoker") a propósito: es la única forma pública de ver conteos, y solo de semanas
-- cerradas. Gana la reseña con más votos; si empatan, la más antigua (y luego el id, para que el
-- resultado sea estable). Una reseña borrada o de un juego no publicado deja de competir.
create view public.weekly_winners as
with tally as (
  select v.week_start, v.review_id, count(*)::int as vote_count
  from public.review_votes v
  join public.reviews r on r.id = v.review_id
  join public.games g on g.id = r.game_id and g.status = 'published'
  where v.week_start < public.week_start(now())
  group by v.week_start, v.review_id
)
select distinct on (t.week_start) t.week_start, t.review_id, t.vote_count
from tally t
join public.reviews r on r.id = t.review_id
order by t.week_start, t.vote_count desc, r.created_at asc, r.id asc;

revoke all on public.weekly_winners from anon, authenticated;
grant select on public.weekly_winners to anon, authenticated;
