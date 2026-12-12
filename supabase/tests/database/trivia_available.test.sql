-- Pruebas de trivia_available(): qué modos se pueden jugar. Se corren con: npx supabase test db
begin;
select plan(9);

create function pg_temp.val_as(p_role text, p_sql text)
returns text
language plpgsql
as $$
declare
  v_val text;
begin
  perform set_config('request.jwt.claims', json_build_object('role', p_role)::text, true);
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

insert into auth.users (id, email) values ('b0000000-0000-0000-0000-000000000001', 'user1@test.local');

insert into public.games (id, slug, title, studio, release_year, platforms, genres, rating, review_body) values
  ('c0000000-0000-0000-0000-000000000001', 'juego-1', 'Uno', 'E', 2020, array['PC'], array['RPG'], 8, 'Reseña del editor.'),
  ('c0000000-0000-0000-0000-000000000002', 'juego-2', 'Dos', 'E', 2020, array['PC'], array['RPG'], 8, 'Reseña del editor.');
insert into public.games (id, slug, title, studio, release_year, platforms, genres, from_community, status, proposed_by)
values ('c0000000-0000-0000-0000-000000000003', 'pendiente', 'Pendiente', 'E', 2021, array['PC'], array['RPG'], true, 'pending', 'b0000000-0000-0000-0000-000000000001');

-- Parte de cero: la migración de preguntas iniciales ya cargó preguntas reales (se deshace al terminar).
delete from public.trivia_questions;

-- 12 generales, 10 del juego 1, 3 del juego 2, 10 de un juego sin publicar y 8 borradores del juego 2.
insert into public.trivia_questions (game_id, body, options, correct_index, published)
select null, 'Pregunta general ' || i, array['Correcta', 'B', 'C', 'D'], 0, true from generate_series(1, 12) i;
insert into public.trivia_questions (game_id, body, options, correct_index, published)
select 'c0000000-0000-0000-0000-000000000001', 'Pregunta del juego uno ' || i, array['Correcta', 'B', 'C', 'D'], 0, true from generate_series(1, 10) i;
insert into public.trivia_questions (game_id, body, options, correct_index, published)
select 'c0000000-0000-0000-0000-000000000002', 'Pregunta del juego dos ' || i, array['Correcta', 'B', 'C', 'D'], 0, true from generate_series(1, 3) i;
insert into public.trivia_questions (game_id, body, options, correct_index, published)
select 'c0000000-0000-0000-0000-000000000003', 'Pregunta del pendiente ' || i, array['Correcta', 'B', 'C', 'D'], 0, true from generate_series(1, 10) i;
insert into public.trivia_questions (game_id, body, options, correct_index, published)
select 'c0000000-0000-0000-0000-000000000002', 'Borrador del juego dos ' || i, array['Correcta', 'B', 'C', 'D'], 0, false from generate_series(1, 8) i;

select is(pg_temp.val_as('anon', $$select count(*) from public.trivia_available()$$), '2', 'visitors_see_the_mix_and_one_game');
select is(pg_temp.val_as('anon', $$select questions from public.trivia_available() where game_id is null$$), '35', 'the_mix_counts_every_published_question');
select is(pg_temp.val_as('anon', $$select slug from public.trivia_available() where game_id = 'c0000000-0000-0000-0000-000000000001'$$), 'juego-1', 'a_game_with_ten_questions_is_available');
select is(pg_temp.val_as('anon', $$select count(*) from public.trivia_available() where game_id = 'c0000000-0000-0000-0000-000000000002'$$), '0', 'drafts_do_not_make_a_game_available');
select is(pg_temp.val_as('anon', $$select count(*) from public.trivia_available() where game_id = 'c0000000-0000-0000-0000-000000000003'$$), '0', 'a_game_that_is_not_published_is_not_available');

delete from public.trivia_questions where body not like 'Pregunta general %' or body = 'Pregunta general 12';
delete from public.trivia_questions where body in ('Pregunta general 8', 'Pregunta general 9', 'Pregunta general 10', 'Pregunta general 11');
select is(pg_temp.val_as('anon', $$select count(*) from public.trivia_available()$$), '0', 'with_fewer_than_ten_published_questions_nothing_is_available');

select ok(pg_get_function_result('public.trivia_available()'::regprocedure) !~* 'body|options|correct', 'it_never_returns_questions_or_answers');
select ok(has_function_privilege('anon', 'public.trivia_available()', 'execute'), 'visitors_can_call_it');
select ok(has_function_privilege('authenticated', 'public.trivia_available()', 'execute'), 'signed_in_people_can_call_it');

select * from finish();
rollback;
