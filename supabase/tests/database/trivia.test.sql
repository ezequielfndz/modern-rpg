-- Pruebas de la trivia: preguntas, partidas, puntajes, tiempos y rankings. Se corren con: npx supabase test db
-- Códigos propios: TR001 = sin sesión, TR002 = límite diario, TR003 = pocas preguntas, TR004 = partida ajena o inexistente,
-- TR005 = partida terminada, TR006 = la pregunta no se pidió o ya se respondió.

begin;
select plan(70);

-- Ayudantes: ejecutan una sentencia con el rol y el usuario indicados.
create function pg_temp.run_as(p_role text, p_uid uuid, p_sql text)
returns text
language plpgsql
as $$
declare
  v_state text := 'ok';
begin
  perform set_config('request.jwt.claims', json_build_object('sub', p_uid, 'role', p_role)::text, true);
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
  perform set_config('request.jwt.claims', json_build_object('sub', p_uid, 'role', p_role)::text, true);
  execute format('set local role %I', p_role);
  execute p_sql into v_count;
  reset role;
  return v_count;
end;
$$;

-- val_as devuelve el valor (como texto) de una consulta, o 'ERR:' y el código si falla.
create function pg_temp.val_as(p_role text, p_uid uuid, p_sql text)
returns text
language plpgsql
as $$
declare
  v_val text;
begin
  perform set_config('request.jwt.claims', json_build_object('sub', p_uid, 'role', p_role)::text, true);
  execute format('set local role %I', p_role);
  begin
    execute p_sql into v_val;
  exception when others then
    v_val := 'ERR:' || sqlstate;
  end;
  reset role;
  return v_val;
end;
$$;

-- play contesta la pregunta actual de una partida como esa persona. Antes simula que la pregunta se mostró
-- hace p_elapsed segundos (dentro de una transacción now() no avanza). Devuelve los puntos que dio.
create function pg_temp.play(p_run uuid, p_uid uuid, p_right boolean, p_elapsed numeric)
returns int
language plpgsql
as $$
declare
  v_pos int;
  v_correct int;
  v_chosen int;
  v_points int;
begin
  perform set_config('request.jwt.claims', json_build_object('sub', p_uid, 'role', 'authenticated')::text, true);
  set local role authenticated;
  perform * from public.trivia_question(p_run);
  reset role;
  select pos into v_pos from public.trivia_runs where id = p_run;
  update public.trivia_run_questions set served_at = now() - make_interval(secs => p_elapsed)
    where run_id = p_run and pos = v_pos;
  select correct_pos into v_correct from public.trivia_run_questions where run_id = p_run and pos = v_pos;
  v_chosen := case when p_right then v_correct else (v_correct + 1) % 4 end;
  set local role authenticated;
  select a.points into v_points from public.trivia_answer(p_run, v_chosen) a;
  reset role;
  return v_points;
end;
$$;

create temp table ids (k text primary key, v text);

-- Datos de prueba. Admin a1; personas u1, u2, u3. Juegos c1 (con 10 preguntas) y c2 (con 3).
insert into auth.users (id, email) values
  ('a0000000-0000-0000-0000-000000000001', 'admin@test.local'),
  ('b0000000-0000-0000-0000-000000000001', 'user1@test.local'),
  ('b0000000-0000-0000-0000-000000000002', 'user2@test.local'),
  ('b0000000-0000-0000-0000-000000000003', 'user3@test.local');
update public.profiles set role = 'admin' where id = 'a0000000-0000-0000-0000-000000000001';

insert into public.games (id, slug, title, studio, release_year, platforms, genres, rating, review_body) values
  ('c0000000-0000-0000-0000-000000000001', 'juego-1', 'Uno', 'E', 2020, array['PC'], array['RPG'], 8, 'Reseña del editor.'),
  ('c0000000-0000-0000-0000-000000000002', 'juego-2', 'Dos', 'E', 2020, array['PC'], array['RPG'], 8, 'Reseña del editor.');

-- 12 generales publicadas, 10 del juego 1, 3 del juego 2 y 1 borrador. La opción correcta de todas es la primera.
-- Parte de cero: la migración de preguntas iniciales ya cargó preguntas reales (se deshace al terminar).
delete from public.trivia_questions;

insert into public.trivia_questions (game_id, body, options, correct_index, explanation, published)
select null, 'Pregunta general ' || i, array['Correcta', 'Opción B', 'Opción C', 'Opción D'], 0, 'Explicación ' || i, true from generate_series(1, 12) i;
insert into public.trivia_questions (game_id, body, options, correct_index, explanation, published)
select 'c0000000-0000-0000-0000-000000000001', 'Pregunta del juego uno ' || i, array['Opción A', 'Correcta', 'Opción C', 'Opción D'], 1, 'Explicación ' || i, true from generate_series(1, 10) i;
insert into public.trivia_questions (game_id, body, options, correct_index, explanation, published)
select 'c0000000-0000-0000-0000-000000000002', 'Pregunta del juego dos ' || i, array['Opción A', 'Opción B', 'Correcta', 'Opción D'], 2, null, true from generate_series(1, 3) i;
insert into public.trivia_questions (body, options, correct_index, published)
values ('Borrador sin publicar', array['Correcta', 'B', 'C', 'D'], 0, false);

-- Las preguntas (con su respuesta) no se leen por la API: solo las gestiona el administrador.
select is(pg_temp.run_as('anon', null, $$select count(*) from public.trivia_questions$$), '42501', 'visitors_cannot_read_questions');
select is(pg_temp.count_as('authenticated', 'b0000000-0000-0000-0000-000000000001', $$select count(*)::int from public.trivia_questions$$), 0, 'a_regular_person_sees_no_questions');
select is(pg_temp.count_as('authenticated', 'a0000000-0000-0000-0000-000000000001', $$select count(*)::int from public.trivia_questions$$), 26, 'admin_sees_all_questions');
select is(pg_temp.run_as('authenticated', 'b0000000-0000-0000-0000-000000000001', $$insert into public.trivia_questions (body, options, correct_index) values ('Pregunta de prueba', array['A','B','C','D'], 0)$$), '42501', 'a_regular_person_cannot_add_questions');
select is(pg_temp.run_as('authenticated', 'a0000000-0000-0000-0000-000000000001', $$insert into public.trivia_questions (body, options, correct_index) values ('Pregunta de prueba', array['A','B','C','D'], 0)$$), 'ok', 'admin_can_add_questions');
select is(pg_temp.run_as('authenticated', 'a0000000-0000-0000-0000-000000000001', $$insert into public.trivia_questions (body, options, correct_index) values ('Pregunta de prueba', array['A','B','C'], 0)$$), '23514', 'a_question_needs_four_options');
select is(pg_temp.run_as('authenticated', 'a0000000-0000-0000-0000-000000000001', $$insert into public.trivia_questions (body, options, correct_index) values ('Pregunta de prueba', array['A','B','C','C'], 0)$$), '23514', 'options_cannot_repeat');
select is(pg_temp.run_as('authenticated', 'a0000000-0000-0000-0000-000000000001', $$insert into public.trivia_questions (body, options, correct_index) values ('Pregunta de prueba', array['A','B','C','D'], 4)$$), '23514', 'the_correct_index_is_between_0_and_3');

-- Empezar una partida.
select is(pg_temp.run_as('anon', null, $$select public.trivia_start()$$), '42501', 'visitors_cannot_start_a_run');
insert into ids select 'run1', pg_temp.val_as('authenticated', 'b0000000-0000-0000-0000-000000000001', $$select public.trivia_start()$$);
select matches((select v from ids where k = 'run1'), '^[0-9a-f-]{36}$', 'starting_returns_the_run_id');
select is((select count(*)::int from public.trivia_run_questions where run_id = (select v::uuid from ids where k = 'run1')), 10, 'a_run_has_ten_questions');
select is((select count(distinct question_id)::int from public.trivia_run_questions where run_id = (select v::uuid from ids where k = 'run1')), 10, 'questions_do_not_repeat_in_a_run');
select ok(not exists (
  select 1 from public.trivia_run_questions rq join public.trivia_questions q on q.id = rq.question_id
  where rq.run_id = (select v::uuid from ids where k = 'run1')
    and (select array_agg(o order by o) from unnest(rq.options) o) is distinct from (select array_agg(o order by o) from unnest(q.options) o)
), 'shuffled_options_are_the_same_four');
select ok(not exists (
  select 1 from public.trivia_run_questions rq join public.trivia_questions q on q.id = rq.question_id
  where rq.run_id = (select v::uuid from ids where k = 'run1') and rq.options[rq.correct_pos + 1] <> q.options[q.correct_index + 1]
), 'the_stored_correct_position_points_to_the_correct_text');
select ok(not exists (
  select 1 from public.trivia_run_questions rq join public.trivia_questions q on q.id = rq.question_id
  where rq.run_id = (select v::uuid from ids where k = 'run1') and not q.published
), 'drafts_never_make_it_into_a_run');
select is(pg_temp.val_as('authenticated', 'b0000000-0000-0000-0000-000000000001', $$select public.trivia_start()$$), (select v from ids where k = 'run1'), 'starting_again_resumes_the_run_in_progress');
select is((select count(*)::int from public.trivia_runs where user_id = 'b0000000-0000-0000-0000-000000000001'), 1, 'resuming_does_not_use_another_run');

-- Quién ve qué.
select is(pg_temp.count_as('authenticated', 'b0000000-0000-0000-0000-000000000001', format($$select count(*)::int from public.trivia_runs where id = %L$$, (select v from ids where k = 'run1'))), 1, 'a_person_sees_their_own_run');
select is(pg_temp.count_as('authenticated', 'b0000000-0000-0000-0000-000000000002', format($$select count(*)::int from public.trivia_runs where id = %L$$, (select v from ids where k = 'run1'))), 0, 'a_person_does_not_see_someone_elses_run');
select is(pg_temp.count_as('authenticated', 'b0000000-0000-0000-0000-000000000001', $$select count(*)::int from public.trivia_run_questions$$), 0, 'the_questions_of_a_run_in_progress_are_not_readable');
select is(pg_temp.run_as('anon', null, $$select count(*) from public.trivia_runs$$), '42501', 'visitors_cannot_read_runs');
select ok(pg_get_function_result('public.trivia_question(uuid)'::regprocedure) !~* 'correct', 'the_question_function_never_returns_the_answer');
select is(pg_temp.val_as('authenticated', 'b0000000-0000-0000-0000-000000000002', format($$select count(*) from public.trivia_question(%L)$$, (select v from ids where k = 'run1'))), 'ERR:TR004', 'a_run_that_is_not_yours_is_rejected');
select is(pg_temp.val_as('authenticated', 'b0000000-0000-0000-0000-000000000001', format($$select points from public.trivia_answer(%L, 7)$$, (select v from ids where k = 'run1'))), 'ERR:22023', 'an_option_outside_0_to_3_is_rejected');
select is(pg_temp.val_as('authenticated', 'b0000000-0000-0000-0000-000000000001', format($$select points from public.trivia_answer(%L, 0)$$, (select v from ids where k = 'run1'))), 'ERR:TR006', 'cannot_answer_a_question_that_was_not_requested');

-- Una partida completa de u1. Puntos esperados por pregunta:
-- 1: acierta en 2,5 s = 3 + 3 = 6 | 2: en 0,5 s con racha = 3 + 5 + 1 = 9 | 3: en 6 s con racha = 3 + 0 + 1 = 4 | 4: error = 0
-- 5: en 1,2 s sin racha = 3 + 4 = 7 | 6: acierta pero a los 12 s = 0 | 7: se vence sola = 0
-- 8: en 4,9 s = 3 + 1 = 4 | 9: en 5,0 s con racha = 3 + 0 + 1 = 4 | 10: error = 0. Total 34, seis aciertos.
select is(pg_temp.play((select v::uuid from ids where k = 'run1'), 'b0000000-0000-0000-0000-000000000001', true, 2.5), 6, 'q1_right_at_2_5_seconds_gives_6');
select is(pg_temp.play((select v::uuid from ids where k = 'run1'), 'b0000000-0000-0000-0000-000000000001', true, 0.5), 9, 'q2_right_at_0_5_seconds_with_streak_gives_9');
select is(pg_temp.play((select v::uuid from ids where k = 'run1'), 'b0000000-0000-0000-0000-000000000001', true, 6), 4, 'q3_right_after_5_seconds_has_no_speed_bonus');
select is(pg_temp.play((select v::uuid from ids where k = 'run1'), 'b0000000-0000-0000-0000-000000000001', false, 1), 0, 'q4_wrong_gives_nothing');
select is(pg_temp.play((select v::uuid from ids where k = 'run1'), 'b0000000-0000-0000-0000-000000000001', true, 1.2), 7, 'q5_right_after_a_miss_has_no_streak_bonus');
select is(pg_temp.play((select v::uuid from ids where k = 'run1'), 'b0000000-0000-0000-0000-000000000001', true, 12), 0, 'q6_right_but_after_the_time_limit_gives_nothing');
select is((select correct from public.trivia_run_questions where run_id = (select v::uuid from ids where k = 'run1') and pos = 6), false, 'a_late_answer_is_not_marked_correct');

-- La 7 se deja vencer: al pedir la siguiente pregunta, la vencida se cierra sola.
select is(pg_temp.val_as('authenticated', 'b0000000-0000-0000-0000-000000000001', format($$select count(*) from public.trivia_question(%L)$$, (select v from ids where k = 'run1'))), '1', 'the_seventh_question_is_served');
update public.trivia_run_questions set served_at = now() - interval '12 seconds'
  where run_id = (select v::uuid from ids where k = 'run1') and pos = 7;
select is(pg_temp.val_as('authenticated', 'b0000000-0000-0000-0000-000000000001', format($$select pos from public.trivia_question(%L)$$, (select v from ids where k = 'run1'))), '8', 'an_expired_question_closes_itself_and_the_next_one_comes');
select is((select points from public.trivia_run_questions where run_id = (select v::uuid from ids where k = 'run1') and pos = 7), 0, 'an_expired_question_scores_nothing');
select ok((select chosen is null and answered_at is not null from public.trivia_run_questions where run_id = (select v::uuid from ids where k = 'run1') and pos = 7), 'an_expired_question_has_no_chosen_option');

select is(pg_temp.play((select v::uuid from ids where k = 'run1'), 'b0000000-0000-0000-0000-000000000001', true, 4.9), 4, 'q8_right_at_4_9_seconds_gives_3_plus_1');
select is(pg_temp.play((select v::uuid from ids where k = 'run1'), 'b0000000-0000-0000-0000-000000000001', true, 5), 4, 'q9_at_exactly_5_seconds_has_no_bonus_but_keeps_the_streak');
select is(pg_temp.play((select v::uuid from ids where k = 'run1'), 'b0000000-0000-0000-0000-000000000001', false, 1), 0, 'q10_wrong_gives_nothing');

select is((select score from public.trivia_runs where id = (select v::uuid from ids where k = 'run1')), 34, 'the_run_adds_up_to_34');
select is((select correct_count from public.trivia_runs where id = (select v::uuid from ids where k = 'run1')), 6, 'the_run_has_six_correct_answers');
select ok((select finished_at is not null from public.trivia_runs where id = (select v::uuid from ids where k = 'run1')), 'the_run_is_finished_after_the_tenth_answer');
select is((select score from public.trivia_results where run_id = (select v::uuid from ids where k = 'run1')), 34, 'a_finished_run_leaves_a_result');
select is((select week from public.trivia_results where run_id = (select v::uuid from ids where k = 'run1')), public.week_start(now()), 'the_result_belongs_to_the_current_week');
select is(pg_temp.val_as('authenticated', 'b0000000-0000-0000-0000-000000000001', format($$select count(*) from public.trivia_question(%L)$$, (select v from ids where k = 'run1'))), '0', 'a_finished_run_has_no_more_questions');
select is(pg_temp.val_as('authenticated', 'b0000000-0000-0000-0000-000000000001', format($$select points from public.trivia_answer(%L, 0)$$, (select v from ids where k = 'run1'))), 'ERR:TR005', 'a_finished_run_cannot_be_answered');
select is(pg_temp.count_as('authenticated', 'b0000000-0000-0000-0000-000000000001', format($$select count(*)::int from public.trivia_run_questions where run_id = %L$$, (select v from ids where k = 'run1'))), 10, 'the_owner_can_review_a_finished_run');
select is(pg_temp.count_as('authenticated', 'b0000000-0000-0000-0000-000000000002', format($$select count(*)::int from public.trivia_run_questions where run_id = %L$$, (select v from ids where k = 'run1'))), 0, 'nobody_else_can_review_it');

-- Resultados y rankings: públicos, sin datos privados.
select is(pg_temp.count_as('anon', null, $$select count(*)::int from public.trivia_results$$), 1, 'visitors_can_read_results');
select is(pg_temp.run_as('anon', null, format($$insert into public.trivia_results (run_id, user_id, week, score, correct_count, finished_at) values (gen_random_uuid(), 'b0000000-0000-0000-0000-000000000001', %L, 999, 10, now())$$, current_date)), '42501', 'visitors_cannot_write_results');
select is(pg_temp.run_as('authenticated', 'b0000000-0000-0000-0000-000000000001', format($$insert into public.trivia_results (run_id, user_id, week, score, correct_count, finished_at) values (%L, 'b0000000-0000-0000-0000-000000000001', %L, 999, 10, now())$$, (select v from ids where k = 'run1'), current_date)), '42501', 'people_cannot_write_their_own_results');
select is(pg_temp.run_as('authenticated', 'b0000000-0000-0000-0000-000000000001', format($$update public.trivia_runs set score = 999 where id = %L$$, (select v from ids where k = 'run1'))), '42501', 'people_cannot_change_their_own_score');

-- u2 hace una partida perfecta: 8 + 9 × 9 = 89 (el máximo).
insert into ids select 'run_u2', pg_temp.val_as('authenticated', 'b0000000-0000-0000-0000-000000000002', $$select public.trivia_start()$$);
create temp table played_u2 as
  select pg_temp.play((select v::uuid from ids where k = 'run_u2'), 'b0000000-0000-0000-0000-000000000002', true, 0.5) from generate_series(1, 10);
select is((select score from public.trivia_runs where id = (select v::uuid from ids where k = 'run_u2')), 89, 'a_perfect_run_scores_89');

-- u1 juega otra partida: acierta la primera en 0,5 s (8) y falla el resto.
insert into ids select 'run2', pg_temp.val_as('authenticated', 'b0000000-0000-0000-0000-000000000001', $$select public.trivia_start()$$);
create temp table played_run2 as
  select pg_temp.play((select v::uuid from ids where k = 'run2'), 'b0000000-0000-0000-0000-000000000001', n = 1, 0.5) from generate_series(1, 10) n;
select is((select score from public.trivia_runs where id = (select v::uuid from ids where k = 'run2')), 8, 'the_second_run_scores_8');

select is(pg_temp.val_as('anon', null, $$select count(*) from public.trivia_ranking_weekly()$$), '2', 'the_weekly_ranking_has_one_row_per_person');
select is(pg_temp.val_as('anon', null, $$select user_id from public.trivia_ranking_weekly() where place = 1$$), 'b0000000-0000-0000-0000-000000000002', 'the_weekly_leader_has_the_best_run');
select is(pg_temp.val_as('anon', null, $$select score from public.trivia_ranking_weekly() where user_id = 'b0000000-0000-0000-0000-000000000001'$$), '34', 'the_weekly_ranking_keeps_each_persons_best_run');
select is(pg_temp.val_as('anon', null, $$select score from public.trivia_ranking_total() where user_id = 'b0000000-0000-0000-0000-000000000001'$$), '42', 'the_total_ranking_adds_up_every_run');
select ok(pg_get_function_result('public.trivia_ranking_weekly(date)'::regprocedure) !~* 'email', 'the_ranking_never_shows_emails');

-- Límite diario: 3 partidas por día argentino.
insert into ids select 'run3', pg_temp.val_as('authenticated', 'b0000000-0000-0000-0000-000000000001', $$select public.trivia_start()$$);
select matches((select v from ids where k = 'run3'), '^[0-9a-f-]{36}$', 'the_third_run_of_the_day_starts');
update public.trivia_runs set finished_at = now() where id = (select v::uuid from ids where k = 'run3');
select is(pg_temp.run_as('authenticated', 'b0000000-0000-0000-0000-000000000001', $$select public.trivia_start()$$), 'TR002', 'the_fourth_run_of_the_day_is_rejected');
update public.trivia_runs set started_at = now() - interval '2 days'
  where user_id = 'b0000000-0000-0000-0000-000000000001' and id <> (select v::uuid from ids where k = 'run3');
select is(pg_temp.run_as('authenticated', 'b0000000-0000-0000-0000-000000000001', $$select public.trivia_start()$$), 'ok', 'runs_from_other_days_do_not_count');

-- Modo por juego y preguntas borradas a mitad de una partida.
select is(pg_temp.run_as('authenticated', 'b0000000-0000-0000-0000-000000000003', $$select public.trivia_start('c0000000-0000-0000-0000-000000000002')$$), 'TR003', 'a_game_with_fewer_than_ten_questions_cannot_be_played');
insert into ids select 'run_game', pg_temp.val_as('authenticated', 'b0000000-0000-0000-0000-000000000003', $$select public.trivia_start('c0000000-0000-0000-0000-000000000001')$$);
select ok(not exists (
  select 1 from public.trivia_run_questions rq join public.trivia_questions q on q.id = rq.question_id
  where rq.run_id = (select v::uuid from ids where k = 'run_game') and q.game_id is distinct from 'c0000000-0000-0000-0000-000000000001'
), 'a_game_run_only_has_questions_of_that_game');
delete from public.trivia_questions where id = (select question_id from public.trivia_run_questions where run_id = (select v::uuid from ids where k = 'run_game') and pos = 1);
select is(pg_temp.val_as('authenticated', 'b0000000-0000-0000-0000-000000000003', format($$select body is not null from public.trivia_question(%L)$$, (select v from ids where k = 'run_game'))), 'true', 'a_deleted_question_still_shows_in_a_run_in_progress');
select ok((select question_id is null from public.trivia_run_questions where run_id = (select v::uuid from ids where k = 'run_game') and pos = 1), 'deleting_a_question_only_unlinks_it_from_runs');

-- Permisos de las funciones.
select ok(not has_function_privilege('anon', 'public.trivia_start(uuid)', 'execute')
  and not has_function_privilege('anon', 'public.trivia_question(uuid)', 'execute')
  and not has_function_privilege('anon', 'public.trivia_answer(uuid, int)', 'execute'), 'visitors_cannot_call_the_game_functions');
select ok(has_function_privilege('authenticated', 'public.trivia_start(uuid)', 'execute')
  and has_function_privilege('authenticated', 'public.trivia_question(uuid)', 'execute')
  and has_function_privilege('authenticated', 'public.trivia_answer(uuid, int)', 'execute'), 'signed_in_people_can_call_the_game_functions');
select ok(not has_function_privilege('anon', 'public.trivia_settle(uuid, int)', 'execute')
  and not has_function_privilege('authenticated', 'public.trivia_settle(uuid, int)', 'execute'), 'the_internal_scoring_function_is_not_callable');
select ok(has_function_privilege('anon', 'public.trivia_ranking_weekly(date)', 'execute')
  and has_function_privilege('anon', 'public.trivia_ranking_total()', 'execute'), 'rankings_are_public');

select * from finish();
rollback;
