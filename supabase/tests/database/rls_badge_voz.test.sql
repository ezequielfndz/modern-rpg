-- Pruebas de la insignia «Voz de la comunidad». Se corren con: npx supabase test db

begin;
select plan(19);

-- run_as devuelve 'ok' o el código de error (BD002 = fondo bloqueado o inexistente).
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

-- Personas: A gana la insignia; B..J son los casos que no la dan; K suma respuestas en dos hilos;
-- H1 y H2 son quienes abren los hilos donde se responde.
insert into auth.users (id, email) values
  ('b0000000-0000-0000-0000-000000000001', 'a@test.local'),
  ('b0000000-0000-0000-0000-000000000002', 'b@test.local'),
  ('b0000000-0000-0000-0000-000000000003', 'c@test.local'),
  ('b0000000-0000-0000-0000-000000000004', 'd@test.local'),
  ('b0000000-0000-0000-0000-000000000005', 'e@test.local'),
  ('b0000000-0000-0000-0000-000000000006', 'f@test.local'),
  ('b0000000-0000-0000-0000-000000000007', 'g@test.local'),
  ('b0000000-0000-0000-0000-000000000008', 'h@test.local'),
  ('b0000000-0000-0000-0000-000000000009', 'i@test.local'),
  ('b0000000-0000-0000-0000-000000000010', 'j@test.local'),
  ('b0000000-0000-0000-0000-000000000011', 'k@test.local'),
  ('b0000000-0000-0000-0000-000000000020', 'host1@test.local'),
  ('b0000000-0000-0000-0000-000000000021', 'host2@test.local');

-- Hilos de H1: una discusión (X1), otra que se oculta después (X2) y una sugerencia (X3). H2: una discusión (X4).
insert into public.threads (id, author_id, kind, category, title, body) values
  ('e0000000-0000-0000-0000-0000000000a1', 'b0000000-0000-0000-0000-000000000020', 'discusion', 'general', 'Hilo X1', 'Cuerpo del hilo X1, largo.'),
  ('e0000000-0000-0000-0000-0000000000a2', 'b0000000-0000-0000-0000-000000000020', 'discusion', 'general', 'Hilo X2', 'Cuerpo del hilo X2, largo.'),
  ('e0000000-0000-0000-0000-0000000000a3', 'b0000000-0000-0000-0000-000000000020', 'sugerencia', null, 'Sugerencia X3', 'Cuerpo de la sugerencia X3.'),
  ('e0000000-0000-0000-0000-0000000000a4', 'b0000000-0000-0000-0000-000000000021', 'discusion', 'general', 'Hilo X4', 'Cuerpo del hilo X4, largo.');

-- Un hilo propio (discusión) para cada caso. E abre una sugerencia, no una discusión; B no abre nada.
insert into public.threads (id, author_id, kind, category, title, body) values
  ('e0000000-0000-0000-0000-0000000000b1', 'b0000000-0000-0000-0000-000000000001', 'discusion', 'general', 'Hilo de A', 'Cuerpo del hilo de A, largo.'),
  ('e0000000-0000-0000-0000-0000000000b3', 'b0000000-0000-0000-0000-000000000003', 'discusion', 'general', 'Hilo de C', 'Cuerpo del hilo de C, largo.'),
  ('e0000000-0000-0000-0000-0000000000b4', 'b0000000-0000-0000-0000-000000000004', 'discusion', 'general', 'Hilo de D', 'Cuerpo del hilo de D, largo.'),
  ('e0000000-0000-0000-0000-0000000000b6', 'b0000000-0000-0000-0000-000000000006', 'discusion', 'general', 'Hilo de F', 'Cuerpo del hilo de F, largo.'),
  ('e0000000-0000-0000-0000-0000000000b7', 'b0000000-0000-0000-0000-000000000007', 'discusion', 'general', 'Hilo de G', 'Cuerpo del hilo de G, largo.'),
  ('e0000000-0000-0000-0000-0000000000b8', 'b0000000-0000-0000-0000-000000000008', 'discusion', 'general', 'Hilo de H', 'Cuerpo del hilo de H, largo.'),
  ('e0000000-0000-0000-0000-0000000000b9', 'b0000000-0000-0000-0000-000000000009', 'discusion', 'general', 'Hilo de I', 'Cuerpo del hilo de I, largo.'),
  ('e0000000-0000-0000-0000-0000000000bb', 'b0000000-0000-0000-0000-000000000011', 'discusion', 'general', 'Hilo de K', 'Cuerpo del hilo de K, largo.');
insert into public.threads (author_id, kind, title, body) values
  ('b0000000-0000-0000-0000-000000000005', 'sugerencia', 'Sugerencia de E', 'Cuerpo de la sugerencia de E.');

-- Ayuda: n respuestas de una persona en un hilo.
create function pg_temp.reply(p_author uuid, p_thread uuid, p_n int) returns void
language sql as $$
  insert into public.thread_replies (thread_id, author_id, body)
  select p_thread, p_author, 'Una respuesta de prueba ' || g from generate_series(1, p_n) g;
$$;

-- A: 5 en X1. B: 5 en X1 (sin hilo propio). C: 4 en X1. D: 5 en X1. E: 5 en X1 (solo una sugerencia).
-- F: 5 en X1. G: 5 en su propio hilo. H: 5 en la sugerencia X3. I: 5 en X2. K: 3 en X1 y 2 en X4.
do $$
begin
  perform pg_temp.reply('b0000000-0000-0000-0000-000000000001', 'e0000000-0000-0000-0000-0000000000a1', 5);
  perform pg_temp.reply('b0000000-0000-0000-0000-000000000002', 'e0000000-0000-0000-0000-0000000000a1', 5);
  perform pg_temp.reply('b0000000-0000-0000-0000-000000000003', 'e0000000-0000-0000-0000-0000000000a1', 4);
  perform pg_temp.reply('b0000000-0000-0000-0000-000000000004', 'e0000000-0000-0000-0000-0000000000a1', 5);
  perform pg_temp.reply('b0000000-0000-0000-0000-000000000005', 'e0000000-0000-0000-0000-0000000000a1', 5);
  perform pg_temp.reply('b0000000-0000-0000-0000-000000000006', 'e0000000-0000-0000-0000-0000000000a1', 5);
  perform pg_temp.reply('b0000000-0000-0000-0000-000000000007', 'e0000000-0000-0000-0000-0000000000b7', 5);
  perform pg_temp.reply('b0000000-0000-0000-0000-000000000008', 'e0000000-0000-0000-0000-0000000000a3', 5);
  perform pg_temp.reply('b0000000-0000-0000-0000-000000000009', 'e0000000-0000-0000-0000-0000000000a2', 5);
  perform pg_temp.reply('b0000000-0000-0000-0000-000000000011', 'e0000000-0000-0000-0000-0000000000a1', 3);
  perform pg_temp.reply('b0000000-0000-0000-0000-000000000011', 'e0000000-0000-0000-0000-0000000000a4', 2);
end $$;

-- Se oculta después de responder (responder en un hilo oculto no se puede): una respuesta de D, el hilo X2 y el hilo de F.
update public.thread_replies set hidden = true
  where id = (select id from public.thread_replies where author_id = 'b0000000-0000-0000-0000-000000000004' limit 1);
update public.threads set hidden = true where id in ('e0000000-0000-0000-0000-0000000000a2', 'e0000000-0000-0000-0000-0000000000b6');

do $$ begin perform public.award_badges(); end $$;

-- Catálogo.
select is((select name from public.badges where slug = 'voz_comunidad'), 'Voz de la comunidad', 'voz_is_in_the_catalog');
select is((select background from public.badges where slug = 'voz_comunidad'), 'taberna', 'voz_unlocks_the_taberna_background');
select ok(not (select manual from public.badges where slug = 'voz_comunidad'), 'voz_is_given_automatically');

-- Quién la gana.
select ok(exists (select 1 from public.user_badges where user_id = 'b0000000-0000-0000-0000-000000000001' and badge_slug = 'voz_comunidad'), 'one_discussion_and_five_replies_earn_it');
select ok(not exists (select 1 from public.user_badges where user_id = 'b0000000-0000-0000-0000-000000000002' and badge_slug = 'voz_comunidad'), 'replies_without_a_discussion_do_not_earn_it');
select ok(not exists (select 1 from public.user_badges where user_id = 'b0000000-0000-0000-0000-000000000003' and badge_slug = 'voz_comunidad'), 'four_replies_are_not_enough');
select ok(not exists (select 1 from public.user_badges where user_id = 'b0000000-0000-0000-0000-000000000004' and badge_slug = 'voz_comunidad'), 'a_hidden_reply_does_not_count');
select ok(not exists (select 1 from public.user_badges where user_id = 'b0000000-0000-0000-0000-000000000005' and badge_slug = 'voz_comunidad'), 'a_suggestion_is_not_a_discussion');
select ok(not exists (select 1 from public.user_badges where user_id = 'b0000000-0000-0000-0000-000000000006' and badge_slug = 'voz_comunidad'), 'a_hidden_discussion_does_not_count');
select ok(not exists (select 1 from public.user_badges where user_id = 'b0000000-0000-0000-0000-000000000007' and badge_slug = 'voz_comunidad'), 'replies_to_your_own_thread_do_not_count');
select ok(not exists (select 1 from public.user_badges where user_id = 'b0000000-0000-0000-0000-000000000008' and badge_slug = 'voz_comunidad'), 'replies_to_a_suggestion_do_not_count');
select ok(not exists (select 1 from public.user_badges where user_id = 'b0000000-0000-0000-0000-000000000009' and badge_slug = 'voz_comunidad'), 'replies_in_a_hidden_thread_do_not_count');
select ok(exists (select 1 from public.user_badges where user_id = 'b0000000-0000-0000-0000-000000000011' and badge_slug = 'voz_comunidad'), 'replies_in_different_threads_add_up');

-- Sigue repetible, no quita nada y conserva las reglas de antes.
create temp table voz_before as select count(*)::int as n from public.user_badges;
do $$ begin perform public.award_badges(); end $$;
select is((select count(*)::int from public.user_badges), (select n from voz_before), 'award_badges_is_still_repeatable');

update public.threads set hidden = true where id = 'e0000000-0000-0000-0000-0000000000b1';
do $$ begin perform public.award_badges(); end $$;
select ok(exists (select 1 from public.user_badges where user_id = 'b0000000-0000-0000-0000-000000000001' and badge_slug = 'voz_comunidad'), 'the_badge_stays_if_the_discussion_is_hidden_later');
select ok(exists (select 1 from public.user_badges where user_id = 'b0000000-0000-0000-0000-000000000001' and badge_slug = 'pionero'), 'the_older_rules_still_work');

-- El fondo Taberna solo lo puede usar quien tiene la insignia.
select is(pg_temp.run_as('authenticated', 'b0000000-0000-0000-0000-000000000001', $$update public.profiles set background = 'taberna' where id = 'b0000000-0000-0000-0000-000000000001'$$), 'ok', 'the_owner_can_use_the_taberna_background');
select is(pg_temp.run_as('authenticated', 'b0000000-0000-0000-0000-000000000002', $$update public.profiles set background = 'taberna' where id = 'b0000000-0000-0000-0000-000000000002'$$), 'BD002', 'someone_without_the_badge_cannot_use_taberna');
select is((select count(*)::int from public.badges where background = 'taberna'), 1, 'taberna_is_unlocked_by_one_badge_only');

select * from finish();
rollback;
