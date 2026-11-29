-- Perfiles de usuario y catálogo de juegos, con permisos a nivel de base de datos (RLS).

-- ---------------------------------------------------------------------------
-- Perfiles: un registro por usuario de Supabase Auth
-- ---------------------------------------------------------------------------
create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  display_name text,
  avatar_url text,
  role text not null default 'user' check (role in ('user', 'admin')),
  created_at timestamptz not null default now()
);

alter table public.profiles enable row level security;

-- Devuelve true si quien consulta es admin. Usa SECURITY DEFINER para poder leer
-- profiles sin pasar por sus propias políticas (evita recursión).
create function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.profiles
    where id = (select auth.uid())
      and role = 'admin'
  );
$$;

-- Lectura pública (el nombre y el avatar se muestran junto a las reseñas).
create policy "profiles_select_public"
  on public.profiles for select
  to anon, authenticated
  using (true);

-- Cada usuario puede editar solo su propio perfil.
create policy "profiles_update_own"
  on public.profiles for update
  to authenticated
  using (id = (select auth.uid()))
  with check (id = (select auth.uid()));

-- Nadie crea ni borra perfiles desde el cliente: los crea el trigger de abajo.
-- Y desde el cliente solo se pueden editar estas dos columnas, nunca "role".
revoke insert, update, delete on public.profiles from anon, authenticated;
grant update (display_name, avatar_url) on public.profiles to authenticated;

-- Crea el perfil automáticamente cuando alguien se registra.
create function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id, display_name, avatar_url)
  values (
    new.id,
    coalesce(
      new.raw_user_meta_data ->> 'full_name',
      new.raw_user_meta_data ->> 'name',
      new.raw_user_meta_data ->> 'user_name'
    ),
    new.raw_user_meta_data ->> 'avatar_url'
  );
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- ---------------------------------------------------------------------------
-- Juegos
-- ---------------------------------------------------------------------------
create table public.games (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  title text not null check (char_length(title) between 1 and 120),
  studio text not null check (char_length(studio) between 1 and 120),
  release_year int not null check (release_year between 1980 and 2100),
  platforms text[] not null check (cardinality(platforms) >= 1),
  genres text[] not null check (cardinality(genres) >= 1),
  review_body text not null default '' check (char_length(review_body) <= 20000),
  rating int not null check (rating between 1 and 10),
  cover_path text,
  is_placeholder boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create function public.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create trigger games_set_updated_at
  before update on public.games
  for each row execute function public.set_updated_at();

alter table public.games enable row level security;

create policy "games_select_public"
  on public.games for select
  to anon, authenticated
  using (true);

create policy "games_insert_admin"
  on public.games for insert
  to authenticated
  with check ((select public.is_admin()));

create policy "games_update_admin"
  on public.games for update
  to authenticated
  using ((select public.is_admin()))
  with check ((select public.is_admin()));

create policy "games_delete_admin"
  on public.games for delete
  to authenticated
  using ((select public.is_admin()));
