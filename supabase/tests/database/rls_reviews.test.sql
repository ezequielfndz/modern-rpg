-- Pruebas de permisos (RLS) y reglas de las reseñas de usuarios.
-- Se corren con: npx supabase test db

begin;
select plan(15);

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

-- Datos de prueba: un admin, dos usuarios, dos juegos y una reseña del usuario 1.
insert into auth.users (id, email) values
  ('a0000000-0000-0000-0000-000000000001', 'admin@test.local'),
  ('b0000000-0000-0000-0000-000000000001', 'user1@test.local'),
  ('b0000000-0000-0000-0000-000000000002', 'user2@test.local');

update public.profiles
  set role = 'admin'
  where id = 'a0000000-0000-0000-0000-000000000001';

insert into public.games (id, slug, title, studio, release_year, platforms, genres, rating) values
  ('c0000000-0000-0000-0000-000000000001', 'juego-uno', 'Juego uno', 'Estudio', 2020, array['PC'], array['RPG'], 8),
  ('c0000000-0000-0000-0000-000000000002', 'juego-dos', 'Juego dos', 'Estudio', 2021, array['PC'], array['RPG'], 7);

insert into public.reviews (id, game_id, user_id, rating, body) values
  ('d0000000-0000-0000-0000-000000000001', 'c0000000-0000-0000-0000-000000000001',
   'b0000000-0000-0000-0000-000000000001', 8, 'Reseña de prueba del usuario uno.');

-- 1. Cualquiera puede leer reseñas.
select is(
  pg_temp.count_as('anon', null, $$select count(*)::int from public.reviews$$),
  1,
  'anon_can_read_reviews'
);

-- 2. Un anónimo no puede reseñar.
select is(
  pg_temp.run_as('anon', null, $$
    insert into public.reviews (game_id, user_id, rating, body)
    values ('c0000000-0000-0000-0000-000000000002', 'b0000000-0000-0000-0000-000000000001', 5, 'Reseña de un anónimo.')
  $$),
  '42501',
  'anon_cannot_insert_review'
);

-- 3. Un usuario con sesión puede reseñar con su propio id.
select is(
  pg_temp.run_as('authenticated', 'b0000000-0000-0000-0000-000000000002', $$
    insert into public.reviews (game_id, user_id, rating, body)
    values ('c0000000-0000-0000-0000-000000000001',
            'b0000000-0000-0000-0000-000000000002', 6, 'Reseña de prueba del usuario dos.')
  $$),
  'ok',
  'user_can_insert_own_review'
);

-- 4. Un usuario no puede reseñar haciéndose pasar por otro.
select is(
  pg_temp.run_as('authenticated', 'b0000000-0000-0000-0000-000000000002', $$
    insert into public.reviews (game_id, user_id, rating, body)
    values ('c0000000-0000-0000-0000-000000000002', 'b0000000-0000-0000-0000-000000000001', 9, 'Reseña a nombre de otro.')
  $$),
  '42501',
  'user_cannot_insert_review_as_someone_else'
);

-- 5. Una segunda reseña del mismo usuario para el mismo juego se rechaza.
select is(
  pg_temp.run_as('authenticated', 'b0000000-0000-0000-0000-000000000002', $$
    insert into public.reviews (game_id, user_id, rating, body)
    values ('c0000000-0000-0000-0000-000000000001', 'b0000000-0000-0000-0000-000000000002', 7, 'Otra reseña del mismo juego.')
  $$),
  '23505',
  'user_cannot_insert_second_review_for_same_game'
);

-- 6. La puntuación es opcional: se puede reseñar solo con texto.
select is(
  pg_temp.run_as('authenticated', 'b0000000-0000-0000-0000-000000000002', $$
    insert into public.reviews (game_id, user_id, rating, body)
    values ('c0000000-0000-0000-0000-000000000002',
            'b0000000-0000-0000-0000-000000000002', null, 'Reseña sin puntuación, solo texto.')
  $$),
  'ok',
  'user_can_insert_review_without_rating'
);

-- 7. El promedio ignora las reseñas sin puntuación (juego uno: 8 y 6 dan 7.0).
select is(
  pg_temp.count_as('anon', null, $$
    select (average_rating * 10)::int from public.game_rating_stats
    where game_id = 'c0000000-0000-0000-0000-000000000001'
  $$),
  70,
  'stats_average_ignores_missing_ratings'
);

-- 8. Un juego con reseñas pero sin ninguna puntuación tiene 0 puntuaciones.
select is(
  pg_temp.count_as('anon', null, $$
    select rating_count from public.game_rating_stats
    where game_id = 'c0000000-0000-0000-0000-000000000002'
  $$),
  0,
  'stats_rating_count_is_zero_without_ratings'
);

-- 9. Una puntuación fuera de 1 a 10 se rechaza.
select is(
  pg_temp.run_as('authenticated', 'b0000000-0000-0000-0000-000000000001', $$
    insert into public.reviews (game_id, user_id, rating, body)
    values ('c0000000-0000-0000-0000-000000000002', 'b0000000-0000-0000-0000-000000000001', 11, 'Puntuación fuera de rango.')
  $$),
  '23514',
  'rating_out_of_range_is_rejected'
);

-- 10. Un texto de menos de 20 caracteres se rechaza.
select is(
  pg_temp.run_as('authenticated', 'b0000000-0000-0000-0000-000000000001', $$
    insert into public.reviews (game_id, user_id, rating, body)
    values ('c0000000-0000-0000-0000-000000000002', 'b0000000-0000-0000-0000-000000000001', 5, 'Corta')
  $$),
  '23514',
  'short_body_is_rejected'
);

-- 11. El autor puede editar su propia reseña.
do $do$ begin perform pg_temp.run_as('authenticated', 'b0000000-0000-0000-0000-000000000001', $$
  update public.reviews set body = 'Reseña editada por su autor.'
  where id = 'd0000000-0000-0000-0000-000000000001'
$$); end $do$;
select is(
  (select body from public.reviews where id = 'd0000000-0000-0000-0000-000000000001'),
  'Reseña editada por su autor.',
  'user_can_update_own_review'
);

-- 12. Otro usuario no puede editar la reseña ajena (no falla: no toca nada).
do $do$ begin perform pg_temp.run_as('authenticated', 'b0000000-0000-0000-0000-000000000002', $$
  update public.reviews set body = 'Reseña hackeada por otro usuario.'
  where id = 'd0000000-0000-0000-0000-000000000001'
$$); end $do$;
select is(
  (select body from public.reviews where id = 'd0000000-0000-0000-0000-000000000001'),
  'Reseña editada por su autor.',
  'user_cannot_update_others_review'
);

-- 13. El autor no puede mover su reseña a otro juego.
select is(
  pg_temp.run_as('authenticated', 'b0000000-0000-0000-0000-000000000001', $$
    update public.reviews set game_id = 'c0000000-0000-0000-0000-000000000002'
    where id = 'd0000000-0000-0000-0000-000000000001'
  $$),
  '42501',
  'user_cannot_move_review_to_another_game'
);

-- 14. Un usuario no puede borrar reseñas ajenas, pero sí las propias.
-- Intenta borrar todas las del juego uno (la suya y la del usuario uno): solo cae la suya.
do $do$ begin perform pg_temp.run_as('authenticated', 'b0000000-0000-0000-0000-000000000002', $$
  delete from public.reviews where game_id = 'c0000000-0000-0000-0000-000000000001'
$$); end $do$;
select is(
  (select array_agg(id::text order by id) from public.reviews
   where game_id = 'c0000000-0000-0000-0000-000000000001'),
  array['d0000000-0000-0000-0000-000000000001'],
  'user_can_delete_only_own_review'
);

-- 15. El admin puede borrar cualquier reseña.
do $do$ begin perform pg_temp.run_as('authenticated', 'a0000000-0000-0000-0000-000000000001', $$
  delete from public.reviews where id = 'd0000000-0000-0000-0000-000000000001'
$$); end $do$;
select is(
  (select count(*)::int from public.reviews where id = 'd0000000-0000-0000-0000-000000000001'),
  0,
  'admin_can_delete_any_review'
);

select * from finish();
rollback;
