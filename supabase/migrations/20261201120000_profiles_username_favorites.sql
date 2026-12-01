-- Fase 4 (perfiles): usuario público, descripción, personajes favoritos y juegos favoritos.

-- ---------------------------------------------------------------------------
-- Usuarios reservados: no se pueden elegir, para que nadie se haga pasar por el sitio.
-- ---------------------------------------------------------------------------
create function public.reserved_usernames()
returns text[]
language sql
immutable
set search_path = ''
as $$
  select array['admin', 'administrador', 'moderador', 'soporte', 'editor', 'modern_rpg', 'modernrpg'];
$$;

-- Hasta 3 personajes, cada uno de 1 a 40 caracteres.
create function public.valid_favorite_characters(p text[])
returns boolean
language sql
immutable
set search_path = ''
as $$
  select p is not null
    and coalesce(cardinality(p), 0) <= 3
    and not exists (
      select 1 from unnest(p) as c
      where c is null or char_length(btrim(c)) < 1 or char_length(c) > 40
    );
$$;

-- ---------------------------------------------------------------------------
-- Columnas nuevas en profiles
-- ---------------------------------------------------------------------------
alter table public.profiles
  add column username text,
  add column bio text,
  add column favorite_characters text[] not null default '{}';

-- Perfiles existentes: usuario provisorio y nombre dentro de los límites nuevos.
update public.profiles
  set username = 'jugador_' || substr(replace(id::text, '-', ''), 1, 8);

update public.profiles
  set display_name = nullif(left(btrim(display_name), 40), '')
  where display_name is not null;

update public.profiles
  set display_name = null
  where display_name is not null and char_length(display_name) < 2;

alter table public.profiles
  alter column username set not null,
  add constraint profiles_username_key unique (username),
  add constraint profiles_username_format check (username ~ '^[a-z0-9_]{3,20}$'),
  add constraint profiles_username_not_reserved check (not (username = any (public.reserved_usernames()))),
  add constraint profiles_display_name_length check (display_name is null or char_length(display_name) between 2 and 40),
  add constraint profiles_bio_length check (bio is null or char_length(bio) <= 280),
  add constraint profiles_favorite_characters_valid check (public.valid_favorite_characters(favorite_characters));

-- Desde el cliente se editan estas columnas (nunca "role").
grant update (display_name, username, bio, favorite_characters) on public.profiles to authenticated;

-- ---------------------------------------------------------------------------
-- Usuario automático al registrarse: sale del usuario de GitHub, en minúsculas y con
-- guion bajo; si choca, está reservado o no sirve, se le agrega un sufijo al azar.
-- ---------------------------------------------------------------------------
create function public.generate_username(p_hint text, p_id uuid)
returns text
language plpgsql
set search_path = ''
as $$
declare
  v_base text;
  v_candidate text;
  v_try int := 0;
begin
  v_base := left(regexp_replace(lower(coalesce(p_hint, '')), '[^a-z0-9_]+', '_', 'g'), 20);
  if char_length(v_base) < 3 then
    v_base := 'jugador';
  end if;

  v_candidate := v_base;
  while v_try < 10 loop
    if not (v_candidate = any (public.reserved_usernames()))
       and not exists (select 1 from public.profiles where username = v_candidate) then
      return v_candidate;
    end if;
    v_try := v_try + 1;
    v_candidate := left(v_base, 15) || '_' || substr(md5(random()::text || v_try::text), 1, 4);
  end loop;

  -- Último recurso: único porque sale del id de la persona.
  return 'jugador_' || substr(replace(p_id::text, '-', ''), 1, 8);
end;
$$;

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_name text;
begin
  v_name := nullif(left(btrim(coalesce(
    new.raw_user_meta_data ->> 'full_name',
    new.raw_user_meta_data ->> 'name',
    new.raw_user_meta_data ->> 'user_name'
  )), 40), '');
  if v_name is not null and char_length(v_name) < 2 then
    v_name := null;
  end if;

  insert into public.profiles (id, display_name, avatar_url, username)
  values (
    new.id,
    v_name,
    new.raw_user_meta_data ->> 'avatar_url',
    public.generate_username(
      coalesce(new.raw_user_meta_data ->> 'user_name', new.raw_user_meta_data ->> 'preferred_username'),
      new.id
    )
  );
  return new;
end;
$$;

-- ---------------------------------------------------------------------------
-- Juegos favoritos: uno por persona y categoría
-- ---------------------------------------------------------------------------
create table public.favorite_games (
  user_id uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  category text not null check (category in ('historia', 'jugabilidad', 'banda_sonora', 'mundo')),
  game_id uuid not null references public.games (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (user_id, category)
);

create index favorite_games_game_id_idx on public.favorite_games (game_id);

alter table public.favorite_games enable row level security;

create policy "favorite_games_select_public"
  on public.favorite_games for select
  to anon, authenticated
  using (true);

create policy "favorite_games_insert_own"
  on public.favorite_games for insert
  to authenticated
  with check (user_id = (select auth.uid()));

create policy "favorite_games_update_own"
  on public.favorite_games for update
  to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));

create policy "favorite_games_delete_own"
  on public.favorite_games for delete
  to authenticated
  using (user_id = (select auth.uid()));

-- Al cambiar de favorito solo se cambia el juego; categoría y dueño quedan fijos.
revoke all on public.favorite_games from anon, authenticated;
grant select on public.favorite_games to anon, authenticated;
grant insert (user_id, category, game_id) on public.favorite_games to authenticated;
grant update (game_id) on public.favorite_games to authenticated;
grant delete on public.favorite_games to authenticated;
