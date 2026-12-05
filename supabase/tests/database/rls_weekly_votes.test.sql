-- Pruebas de votos semanales y ganadoras. Se corren con: npx supabase test db

begin;
select plan(32);

-- Ayudantes: ejecutan una sentencia con el rol y el usuario indicados.
-- run_as devuelve 'ok' o el código de error (42501 = permiso denegado,
-- 23505 = duplicado; RV001 = voto a la propia reseña, RV002 = reseña de otra semana, RV003 = reseña que no compite).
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

-- Datos de prueba. Admin a1; personas u1, u2, u3.
insert into auth.users (id, email) values
  ('a0000000-0000-0000-0000-000000000001', 'admin@test.local'),
  ('b0000000-0000-0000-0000-000000000001', 'user1@test.local'),
  ('b0000000-0000-0000-0000-000000000002', 'user2@test.local'),
  ('b0000000-0000-0000-0000-000000000003', 'user3@test.local');

update public.profiles set role = 'admin' where id = 'a0000000-0000-0000-0000-000000000001';

-- Juegos publicados c1, c2, c4, c5 y uno pendiente c3.
insert into public.games (id, slug, title, studio, release_year, platforms, genres, rating, review_body) values
  ('c0000000-0000-0000-0000-000000000001', 'juego-1', 'Uno', 'E', 2020, array['PC'], array['RPG'], 8, 'Reseña del editor.'),
  ('c0000000-0000-0000-0000-000000000002', 'juego-2', 'Dos', 'E', 2020, array['PC'], array['RPG'], 8, 'Reseña del editor.'),
  ('c0000000-0000-0000-0000-000000000004', 'juego-4', 'Cuatro', 'E', 2020, array['PC'], array['RPG'], 8, 'Reseña del editor.'),
  ('c0000000-0000-0000-0000-000000000005', 'juego-5', 'Cinco', 'E', 2020, array['PC'], array['RPG'], 8, 'Reseña del editor.');

insert into public.games (id, slug, title, studio, release_year, platforms, genres, from_community, status, proposed_by)
values ('c0000000-0000-0000-0000-000000000003', 'pendiente', 'Pendiente', 'E', 2021, array['PC'], array['RPG'], true, 'pending', 'b0000000-0000-0000-0000-000000000001');

-- Reseñas de esta semana: rA (u2 sobre c1), rB (u3 sobre c1), rP (u2 sobre el juego pendiente).
insert into public.reviews (id, game_id, user_id, rating, body) values
  ('d0000000-0000-0000-0000-00000000000a', 'c0000000-0000-0000-0000-000000000001', 'b0000000-0000-0000-0000-000000000002', 7, 'Reseña A con más de veinte caracteres.'),
  ('d0000000-0000-0000-0000-00000000000b', 'c0000000-0000-0000-0000-000000000001', 'b0000000-0000-0000-0000-000000000003', 7, 'Reseña B con más de veinte caracteres.'),
  ('d0000000-0000-0000-0000-00000000000c', 'c0000000-0000-0000-0000-000000000003', 'b0000000-0000-0000-0000-000000000002', 7, 'Reseña C con más de veinte caracteres.');

-- Reseñas de semanas pasadas. Semana 1 (hace 14 días): o1 (u3 sobre c2) y o2 (u2 sobre c4, una hora más nueva).
-- Semana 2 (hace 7 días): w1 (u2 sobre c5) y w2 (u3 sobre c5, una hora más nueva).
insert into public.reviews (id, game_id, user_id, rating, body, created_at) values
  ('d0000000-0000-0000-0000-0000000000a1', 'c0000000-0000-0000-0000-000000000002', 'b0000000-0000-0000-0000-000000000003', 7, 'Reseña vieja uno con más de veinte caracteres.', now() - interval '14 days'),
  ('d0000000-0000-0000-0000-0000000000a2', 'c0000000-0000-0000-0000-000000000004', 'b0000000-0000-0000-0000-000000000002', 7, 'Reseña vieja dos con más de veinte caracteres.', now() - interval '14 days' + interval '1 hour'),
  ('d0000000-0000-0000-0000-0000000000b1', 'c0000000-0000-0000-0000-000000000005', 'b0000000-0000-0000-0000-000000000002', 7, 'Reseña semana dos A con más de veinte caracteres.', now() - interval '7 days'),
  ('d0000000-0000-0000-0000-0000000000b2', 'c0000000-0000-0000-0000-000000000005', 'b0000000-0000-0000-0000-000000000003', 7, 'Reseña semana dos B con más de veinte caracteres.', now() - interval '7 days' + interval '1 hour');

-- 1. Cálculo de la semana (lunes a domingo, hora de Argentina).
select is(public.week_start('2026-12-06 23:30:00-03'), date '2026-11-30', 'week_start_sunday_belongs_to_monday_of_that_week');
select is(public.week_start('2026-12-07 00:30:00-03'), date '2026-12-07', 'week_start_monday_starts_a_new_week');
select is(public.week_start('2026-12-07 02:30:00+00'), date '2026-11-30', 'week_start_uses_argentina_time_not_utc_sunday');
select is(public.week_start('2026-12-07 03:30:00+00'), date '2026-12-07', 'week_start_uses_argentina_time_not_utc_monday');

-- 5. Votar.
select is(
  pg_temp.run_as('anon', null, $$insert into public.review_votes (review_id) values ('d0000000-0000-0000-0000-00000000000a')$$),
  '42501', 'anon_cannot_vote'
);
select is(
  pg_temp.run_as('authenticated', 'b0000000-0000-0000-0000-000000000001', $$insert into public.review_votes (review_id) values ('d0000000-0000-0000-0000-00000000000a')$$),
  'ok', 'user_can_vote_a_review_of_this_week'
);
select is(
  pg_temp.run_as('authenticated', 'b0000000-0000-0000-0000-000000000001', $$insert into public.review_votes (review_id) values ('d0000000-0000-0000-0000-00000000000b')$$),
  '23505', 'second_vote_in_the_same_week_is_rejected'
);
select is(
  pg_temp.run_as('authenticated', 'b0000000-0000-0000-0000-000000000002', $$insert into public.review_votes (review_id) values ('d0000000-0000-0000-0000-00000000000a')$$),
  'RV001', 'user_cannot_vote_own_review'
);
select is(
  pg_temp.run_as('authenticated', 'b0000000-0000-0000-0000-000000000002', $$insert into public.review_votes (review_id) values ('d0000000-0000-0000-0000-0000000000a1')$$),
  'RV002', 'cannot_vote_a_review_from_a_past_week'
);
select is(
  pg_temp.run_as('authenticated', 'b0000000-0000-0000-0000-000000000003', $$insert into public.review_votes (review_id) values ('d0000000-0000-0000-0000-00000000000c')$$),
  'RV003', 'cannot_vote_a_review_of_an_unpublished_game'
);
select is(
  pg_temp.run_as('authenticated', 'b0000000-0000-0000-0000-000000000003', $$insert into public.review_votes (review_id) values ('d0000000-0000-0000-0000-0000000000ff')$$),
  'RV003', 'cannot_vote_a_review_that_does_not_exist'
);
select is(
  pg_temp.run_as('authenticated', 'b0000000-0000-0000-0000-000000000003', $$insert into public.review_votes (review_id, voter_id) values ('d0000000-0000-0000-0000-00000000000a', 'b0000000-0000-0000-0000-000000000001')$$),
  '42501', 'cannot_vote_in_the_name_of_another_user'
);
select is(
  pg_temp.run_as('authenticated', 'b0000000-0000-0000-0000-000000000003', $$insert into public.review_votes (review_id, week_start) values ('d0000000-0000-0000-0000-00000000000a', '2020-01-06')$$),
  '42501', 'client_cannot_choose_the_week'
);
select is(
  pg_temp.run_as('authenticated', 'b0000000-0000-0000-0000-000000000002', $$insert into public.review_votes (review_id) values ('d0000000-0000-0000-0000-00000000000b')$$),
  'ok', 'another_user_can_vote_in_the_same_week'
);

-- 14. Lectura: cada persona ve solo su voto; nadie más.
select is(
  pg_temp.run_as('anon', null, $$select count(*) from public.review_votes$$),
  '42501', 'anon_cannot_read_votes'
);
select is(
  pg_temp.count_as('authenticated', 'b0000000-0000-0000-0000-000000000001', $$select count(*)::int from public.review_votes$$),
  1, 'user_sees_only_their_own_vote'
);
select is(
  pg_temp.count_as('authenticated', 'a0000000-0000-0000-0000-000000000001', $$select count(*)::int from public.review_votes$$),
  0, 'admin_does_not_see_other_peoples_votes'
);
select is(
  (select week_start from public.review_votes where voter_id = 'b0000000-0000-0000-0000-000000000001'),
  public.week_start(now()), 'the_vote_is_stored_with_the_current_week'
);

-- 18. Los votos no se cambian ni se quitan (decisión: el voto es definitivo).
select is(
  pg_temp.run_as('authenticated', 'b0000000-0000-0000-0000-000000000001', $$update public.review_votes set review_id = 'd0000000-0000-0000-0000-00000000000b'$$),
  '42501', 'vote_cannot_be_changed'
);
select is(
  pg_temp.run_as('authenticated', 'b0000000-0000-0000-0000-000000000001', $$delete from public.review_votes$$),
  '42501', 'vote_cannot_be_removed'
);
select is(
  pg_temp.run_as('authenticated', 'a0000000-0000-0000-0000-000000000001', $$delete from public.review_votes$$),
  '42501', 'not_even_admin_can_delete_votes_from_the_client'
);

-- Votos de semanas pasadas (se cargan sin el trigger, que solo deja votar en la semana actual).
alter table public.review_votes disable trigger user;
insert into public.review_votes (voter_id, review_id, week_start) values
  ('b0000000-0000-0000-0000-000000000001', 'd0000000-0000-0000-0000-0000000000a1', public.week_start(now() - interval '14 days')),
  ('b0000000-0000-0000-0000-000000000003', 'd0000000-0000-0000-0000-0000000000a2', public.week_start(now() - interval '14 days')),
  ('b0000000-0000-0000-0000-000000000001', 'd0000000-0000-0000-0000-0000000000b2', public.week_start(now() - interval '7 days')),
  ('b0000000-0000-0000-0000-000000000002', 'd0000000-0000-0000-0000-0000000000b2', public.week_start(now() - interval '7 days')),
  ('b0000000-0000-0000-0000-000000000003', 'd0000000-0000-0000-0000-0000000000b1', public.week_start(now() - interval '7 days'));
alter table public.review_votes enable trigger user;

-- 21. Ganadoras: solo semanas cerradas, con votos.
select is(
  pg_temp.count_as('anon', null, $$select count(*)::int from public.weekly_winners$$),
  2, 'anyone_can_read_winners_of_closed_weeks'
);
select is(
  pg_temp.count_as('anon', null, $$select count(*)::int from public.weekly_winners where week_start = public.week_start(now())$$),
  0, 'the_current_week_has_no_winner_yet'
);
select is(
  (select review_id from public.weekly_winners where week_start = public.week_start(now() - interval '7 days')),
  'd0000000-0000-0000-0000-0000000000b2'::uuid, 'most_voted_review_wins'
);
select is(
  (select vote_count from public.weekly_winners where week_start = public.week_start(now() - interval '7 days')),
  2, 'winner_vote_count_is_correct'
);
select is(
  (select review_id from public.weekly_winners where week_start = public.week_start(now() - interval '14 days')),
  'd0000000-0000-0000-0000-0000000000a1'::uuid, 'tie_is_won_by_the_oldest_review'
);
select ok(
  not has_table_privilege('authenticated', 'public.weekly_winners', 'insert')
    and not has_table_privilege('authenticated', 'public.weekly_winners', 'update')
    and not has_table_privilege('authenticated', 'public.weekly_winners', 'delete')
    and not has_table_privilege('anon', 'public.weekly_winners', 'insert'),
  'winners_cannot_be_written_from_the_client'
);

-- 27. Si la ganadora se borra, gana la segunda más votada.
delete from public.reviews where id = 'd0000000-0000-0000-0000-0000000000b2';
select is(
  (select review_id from public.weekly_winners where week_start = public.week_start(now() - interval '7 days')),
  'd0000000-0000-0000-0000-0000000000b1'::uuid, 'if_the_winner_is_deleted_the_runner_up_wins'
);
select is(
  (select vote_count from public.weekly_winners where week_start = public.week_start(now() - interval '7 days')),
  1, 'runner_up_keeps_its_own_vote_count'
);

-- 29. Si el juego de la ganadora deja de estar publicado, tampoco compite.
update public.games set from_community = true, proposed_by = 'b0000000-0000-0000-0000-000000000001', status = 'rejected', rejection_reason = 'Prueba de rechazo' where id = 'c0000000-0000-0000-0000-000000000002';
select is(
  (select review_id from public.weekly_winners where week_start = public.week_start(now() - interval '14 days')),
  'd0000000-0000-0000-0000-0000000000a2'::uuid, 'review_of_an_unpublished_game_stops_competing'
);

-- 30. Sin reseñas que compitan, la semana no tiene ganadora.
delete from public.reviews where id = 'd0000000-0000-0000-0000-0000000000b1';
select is(
  (select count(*)::int from public.weekly_winners where week_start = public.week_start(now() - interval '7 days')),
  0, 'a_week_without_competing_reviews_has_no_winner'
);

-- 31. Borrar una reseña borra los votos que recibió.
delete from public.reviews where id = 'd0000000-0000-0000-0000-00000000000a';
select is(
  (select count(*)::int from public.review_votes where review_id = 'd0000000-0000-0000-0000-00000000000a'),
  0, 'votes_are_deleted_with_their_review'
);

select * from finish();
rollback;
