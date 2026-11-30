-- Reseñas y puntuaciones de usuarios, con permisos a nivel de base de datos (RLS).

create table public.reviews (
  id uuid primary key default gen_random_uuid(),
  game_id uuid not null references public.games (id) on delete cascade,
  user_id uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  rating int check (rating between 1 and 10),
  body text not null check (char_length(body) between 20 and 2000),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint reviews_one_per_user_and_game unique (game_id, user_id)
);

create index reviews_user_id_idx on public.reviews (user_id);

create trigger reviews_set_updated_at
  before update on public.reviews
  for each row execute function public.set_updated_at();

alter table public.reviews enable row level security;

-- Cualquiera puede leer reseñas.
create policy "reviews_select_public"
  on public.reviews for select
  to anon, authenticated
  using (true);

-- Solo con sesión, y solo a nombre propio.
create policy "reviews_insert_own"
  on public.reviews for insert
  to authenticated
  with check (user_id = (select auth.uid()));

-- Cada autor edita solo lo suyo.
create policy "reviews_update_own"
  on public.reviews for update
  to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));

-- Cada autor borra lo suyo; el admin puede borrar cualquiera.
create policy "reviews_delete_own_or_admin"
  on public.reviews for delete
  to authenticated
  using (user_id = (select auth.uid()) or (select public.is_admin()));

-- Permisos de columnas: desde el cliente solo se escriben estos campos. Al editar,
-- no se puede cambiar de juego ni de autor.
revoke all on public.reviews from anon, authenticated;
grant select on public.reviews to anon, authenticated;
grant insert (game_id, user_id, rating, body) on public.reviews to authenticated;
grant update (rating, body) on public.reviews to authenticated;
grant delete on public.reviews to authenticated;

-- Resumen por juego. "security_invoker" hace que respete los permisos de quien consulta.
-- El promedio ignora las reseñas sin puntuación; es null si no hay ninguna.
create view public.game_rating_stats
with (security_invoker = true) as
select
  game_id,
  count(*)::int as review_count,
  count(rating)::int as rating_count,
  round(avg(rating), 1) as average_rating
from public.reviews
group by game_id;

grant select on public.game_rating_stats to anon, authenticated;
