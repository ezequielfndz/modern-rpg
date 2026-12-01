-- Pruebas de perfiles (usuario público, descripción, personajes) y juegos favoritos.
-- Se corren con: npx supabase test db

begin;
select plan(29);

-- Ayudantes: ejecutan una sentencia con el rol y el usuario indicados.
-- run_as devuelve 'ok' o el código de error (42501 = permiso denegado,
-- 23505 = duplicado, 23514 = no cumple una regla de la tabla).
create function pg_temp.run_as(p_role text, p_uid uuid, p_sql text)
returns text
language plpgsql
as $$
declare
  v_state text := 'ok';
begin
  perform set_config(
    'request.jwt.claims',
    json_build_object('sub', p_uid, 'role', p_role)::text,
    true
  );
  execute format('set local role %I', p_role);
  begin
    execute p_sql;
  exception when others then
    v_state := sqlstate;
  end;
  reset role;
  return v_state;
end;
$$;

-- count_as devuelve el número que da una consulta del tipo "select count(*)::int ...".
create function pg_temp.count_as(p_role text, p_uid uuid, p_sql text)
returns int
language plpgsql
as $$
declare
  v_count int;
begin
  perform set_config(
    'request.jwt.claims',
    json_build_object('sub', p_uid, 'role', p_role)::text,
    true
  );
  execute format('set local role %I', p_role);
  execute p_sql into v_count;
  reset role;
  return v_count;
end;
$$;

-- Datos de prueba: dos usuarios con usuario de GitHub, uno repetido, uno sin datos y uno reservado.
insert into auth.users (id, email, raw_user_meta_data) values
  ('b0000000-0000-0000-0000-000000000001', 'user1@test.local', '{"user_name": "Ezequiel-Dev", "name": "Ezequiel"}'),
  ('b0000000-0000-0000-0000-000000000002', 'user2@test.local', '{"user_name": "ezequiel_dev"}'),
  ('b0000000-0000-0000-0000-000000000003', 'user3@test.local', null),
  ('b0000000-0000-0000-0000-000000000004', 'user4@test.local', '{"user_name": "admin"}');

insert into public.games (id, slug, title, studio, release_year, platforms, genres, rating) values
  ('c0000000-0000-0000-0000-000000000001', 'juego-uno', 'Juego uno', 'Estudio', 2020, array['PC'], array['RPG'], 8),
  ('c0000000-0000-0000-0000-000000000002', 'juego-dos', 'Juego dos', 'Estudio', 2021, array['PC'], array['RPG'], 7);

-- 1. El usuario sale del usuario de GitHub: minúsculas y guion bajo en lugar de guion.
select is(
  (select username from public.profiles where id = 'b0000000-0000-0000-0000-000000000001'),
  'ezequiel_dev',
  'username_is_generated_from_github_name'
);

-- 2. Si otra persona ya tiene ese usuario, recibe uno distinto y válido.
select is(
  ((select username from public.profiles where id = 'b0000000-0000-0000-0000-000000000002') <> 'ezequiel_dev' and (select username from public.profiles where id = 'b0000000-0000-0000-0000-000000000002') ~ '^[a-z0-9_]{3,20}$'),
  true,
  'username_collision_gets_a_valid_suffix'
);

-- 3. Sin datos de GitHub, el usuario empieza con "jugador".
select is(
  (select username from public.profiles where id = 'b0000000-0000-0000-0000-000000000003') ~ '^jugador',
  true,
  'username_without_github_name_starts_with_jugador'
);

-- 4. Un usuario de GitHub reservado ("admin") no se copia tal cual.
select is(
  ((select username from public.profiles where id = 'b0000000-0000-0000-0000-000000000004') <> 'admin'),
  true,
  'reserved_username_is_never_generated'
);

-- 5. Cualquiera puede leer perfiles públicos.
select is(
  pg_temp.count_as('anon', null, $$select count(*)::int from public.profiles where username = 'ezequiel_dev'$$),
  1,
  'anon_can_read_profiles_by_username'
);

-- 6. Cada persona edita su propio usuario, nombre y descripción.
select is(
  pg_temp.run_as('authenticated', 'b0000000-0000-0000-0000-000000000001', $$update public.profiles set username = 'ezequiel', bio = 'Fan de los JRPG.', display_name = 'Ezequiel F.' where id = 'b0000000-0000-0000-0000-000000000001'$$),
  'ok',
  'user_can_edit_own_profile'
);

-- 7.
select is(
  pg_temp.run_as('authenticated', 'b0000000-0000-0000-0000-000000000001', $$update public.profiles set username = 'Ezequiel' where id = 'b0000000-0000-0000-0000-000000000001'$$),
  '23514',
  'username_with_uppercase_is_rejected'
);

-- 8.
select is(
  pg_temp.run_as('authenticated', 'b0000000-0000-0000-0000-000000000001', $$update public.profiles set username = 'ab' where id = 'b0000000-0000-0000-0000-000000000001'$$),
  '23514',
  'username_too_short_is_rejected'
);

-- 9.
select is(
  pg_temp.run_as('authenticated', 'b0000000-0000-0000-0000-000000000001', $$update public.profiles set username = 'mi usuario' where id = 'b0000000-0000-0000-0000-000000000001'$$),
  '23514',
  'username_with_spaces_is_rejected'
);

-- 10.
select is(
  pg_temp.run_as('authenticated', 'b0000000-0000-0000-0000-000000000001', $$update public.profiles set username = 'admin' where id = 'b0000000-0000-0000-0000-000000000001'$$),
  '23514',
  'reserved_username_is_rejected'
);

-- 11.
select is(
  pg_temp.run_as('authenticated', 'b0000000-0000-0000-0000-000000000001', $$update public.profiles set username = (select username from public.profiles where id = 'b0000000-0000-0000-0000-000000000002') where id = 'b0000000-0000-0000-0000-000000000001'$$),
  '23505',
  'duplicate_username_is_rejected'
);

-- 12.
select is(
  pg_temp.run_as('authenticated', 'b0000000-0000-0000-0000-000000000001', $$update public.profiles set bio = repeat('a', 281) where id = 'b0000000-0000-0000-0000-000000000001'$$),
  '23514',
  'bio_over_280_is_rejected'
);

-- 13.
select is(
  pg_temp.run_as('authenticated', 'b0000000-0000-0000-0000-000000000001', $$update public.profiles set display_name = 'x' where id = 'b0000000-0000-0000-0000-000000000001'$$),
  '23514',
  'display_name_under_2_is_rejected'
);

-- 14.
select is(
  pg_temp.run_as('authenticated', 'b0000000-0000-0000-0000-000000000001', $$update public.profiles set role = 'admin' where id = 'b0000000-0000-0000-0000-000000000001'$$),
  '42501',
  'user_cannot_change_own_role'
);

-- 15. Otra persona no puede editar un perfil ajeno (no falla: no toca nada).
do $do$ begin perform pg_temp.run_as('authenticated', 'b0000000-0000-0000-0000-000000000002', $$update public.profiles set bio = 'Pisado por otro' where id = 'b0000000-0000-0000-0000-000000000001'$$); end $do$;
select is(
  (select bio from public.profiles where id = 'b0000000-0000-0000-0000-000000000001'),
  'Fan de los JRPG.',
  'user_cannot_edit_others_profile'
);

-- 16. Hasta 3 personajes favoritos.
select is(
  pg_temp.run_as('authenticated', 'b0000000-0000-0000-0000-000000000001', $$update public.profiles set favorite_characters = array['Aerith','Geralt','Lulu'] where id = 'b0000000-0000-0000-0000-000000000001'$$),
  'ok',
  'three_favorite_characters_are_allowed'
);

-- 17.
select is(
  pg_temp.run_as('authenticated', 'b0000000-0000-0000-0000-000000000001', $$update public.profiles set favorite_characters = array['A1','B2','C3','D4'] where id = 'b0000000-0000-0000-0000-000000000001'$$),
  '23514',
  'four_favorite_characters_are_rejected'
);

-- 18.
select is(
  pg_temp.run_as('authenticated', 'b0000000-0000-0000-0000-000000000001', $$update public.profiles set favorite_characters = array[repeat('a', 41)] where id = 'b0000000-0000-0000-0000-000000000001'$$),
  '23514',
  'favorite_character_over_40_is_rejected'
);

-- 19.
select is(
  pg_temp.run_as('authenticated', 'b0000000-0000-0000-0000-000000000001', $$update public.profiles set favorite_characters = array['   '] where id = 'b0000000-0000-0000-0000-000000000001'$$),
  '23514',
  'blank_favorite_character_is_rejected'
);

-- 20. Un favorito por categoría, solo a nombre propio.
select is(
  pg_temp.run_as('authenticated', 'b0000000-0000-0000-0000-000000000001', $$insert into public.favorite_games (category, game_id) values ('historia', 'c0000000-0000-0000-0000-000000000001')$$),
  'ok',
  'user_can_set_own_favorite'
);

-- 21.
select is(
  pg_temp.run_as('authenticated', 'b0000000-0000-0000-0000-000000000001', $$insert into public.favorite_games (user_id, category, game_id) values ('b0000000-0000-0000-0000-000000000002', 'mundo', 'c0000000-0000-0000-0000-000000000001')$$),
  '42501',
  'user_cannot_set_favorite_as_someone_else'
);

-- 22.
select is(
  pg_temp.run_as('authenticated', 'b0000000-0000-0000-0000-000000000001', $$insert into public.favorite_games (category, game_id) values ('personajes', 'c0000000-0000-0000-0000-000000000001')$$),
  '23514',
  'unknown_favorite_category_is_rejected'
);

-- 23.
select is(
  pg_temp.run_as('authenticated', 'b0000000-0000-0000-0000-000000000001', $$insert into public.favorite_games (category, game_id) values ('historia', 'c0000000-0000-0000-0000-000000000002')$$),
  '23505',
  'second_favorite_in_same_category_is_rejected'
);

-- 24.
select is(
  pg_temp.run_as('anon', null, $$insert into public.favorite_games (user_id, category, game_id) values ('b0000000-0000-0000-0000-000000000001', 'mundo', 'c0000000-0000-0000-0000-000000000001')$$),
  '42501',
  'anon_cannot_set_favorite'
);

-- 25. Cambiar de favorito: se edita el juego de la categoría.
do $do$ begin perform pg_temp.run_as('authenticated', 'b0000000-0000-0000-0000-000000000001', $$update public.favorite_games set game_id = 'c0000000-0000-0000-0000-000000000002' where category = 'historia'$$); end $do$;
select is(
  (select game_id::text from public.favorite_games where user_id = 'b0000000-0000-0000-0000-000000000001' and category = 'historia'),
  'c0000000-0000-0000-0000-000000000002'::text,
  'user_can_change_own_favorite_game'
);

-- 26.
select is(
  pg_temp.run_as('authenticated', 'b0000000-0000-0000-0000-000000000001', $$update public.favorite_games set category = 'mundo' where user_id = 'b0000000-0000-0000-0000-000000000001'$$),
  '42501',
  'favorite_category_cannot_be_changed'
);

-- 27.
select is(
  pg_temp.count_as('anon', null, $$select count(*)::int from public.favorite_games$$),
  1,
  'anon_can_read_favorites'
);

-- 28. Otra persona no puede borrar favoritos ajenos (no falla: no toca nada).
do $do$ begin perform pg_temp.run_as('authenticated', 'b0000000-0000-0000-0000-000000000002', $$delete from public.favorite_games$$); end $do$;
select is(
  (select count(*)::int from public.favorite_games),
  1,
  'user_cannot_delete_others_favorite'
);

-- 29. Si se borra el juego, se borra el favorito.
delete from public.games where id = 'c0000000-0000-0000-0000-000000000002';
select is(
  (select count(*)::int from public.favorite_games),
  0,
  'deleting_a_game_removes_its_favorites'
);

select * from finish();
rollback;
