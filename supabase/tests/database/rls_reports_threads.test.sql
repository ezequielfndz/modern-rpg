-- Pruebas de reportes de hilos y respuestas. Se corren con: npx supabase test db

begin;
select plan(18);

-- Ayudantes: ejecutan una sentencia con el rol y el usuario indicados.
-- run_as devuelve 'ok' o el código de error (42501 = permiso denegado, 23505 = duplicado,
-- 23503 = no existe o no se ve, 23514 = no cumple una regla de la tabla).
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

insert into public.games (id, slug, title, studio, release_year, platforms, genres, rating, review_body) values
  ('c0000000-0000-0000-0000-000000000001', 'juego-1', 'Uno', 'E', 2020, array['PC'], array['RPG'], 8, 'Reseña del editor.');

insert into public.reviews (id, game_id, user_id, rating, body) values
  ('d0000000-0000-0000-0000-000000000001', 'c0000000-0000-0000-0000-000000000001', 'b0000000-0000-0000-0000-000000000002', 7, 'Reseña con más de veinte caracteres.');

-- T1 (u2, visible), T2 (u2, oculto). Respuestas: R1 (u2 en T1, visible), R2 (u3 en T1, oculta), R3 (u3 en T2, de un hilo oculto).
insert into public.threads (id, author_id, kind, category, title, body) values
  ('e0000000-0000-0000-0000-000000000001', 'b0000000-0000-0000-0000-000000000002', 'discusion', 'general', 'Hilo uno', 'Cuerpo del hilo uno, largo.'),
  ('e0000000-0000-0000-0000-000000000002', 'b0000000-0000-0000-0000-000000000002', 'discusion', 'pregunta', 'Hilo dos', 'Cuerpo del hilo dos, largo.');
insert into public.thread_replies (id, thread_id, author_id, body) values
  ('f0000000-0000-0000-0000-000000000001', 'e0000000-0000-0000-0000-000000000001', 'b0000000-0000-0000-0000-000000000002', 'Respuesta visible.'),
  ('f0000000-0000-0000-0000-000000000002', 'e0000000-0000-0000-0000-000000000001', 'b0000000-0000-0000-0000-000000000003', 'Respuesta oculta.'),
  ('f0000000-0000-0000-0000-000000000003', 'e0000000-0000-0000-0000-000000000002', 'b0000000-0000-0000-0000-000000000003', 'Respuesta de un hilo oculto.');
update public.threads set hidden = true where id = 'e0000000-0000-0000-0000-000000000002';
update public.thread_replies set hidden = true where id = 'f0000000-0000-0000-0000-000000000002';

select is(
  pg_temp.run_as('authenticated', 'b0000000-0000-0000-0000-000000000001', $$insert into public.reports (target_type, target_id, reason) values ('thread', 'e0000000-0000-0000-0000-000000000001', 'spam')$$),
  'ok', 'can_report_a_visible_thread'
);
select is(
  pg_temp.run_as('authenticated', 'b0000000-0000-0000-0000-000000000001', $$insert into public.reports (target_type, target_id, reason) values ('reply', 'f0000000-0000-0000-0000-000000000001', 'otro')$$),
  'ok', 'can_report_a_visible_reply'
);
select is(
  pg_temp.run_as('authenticated', 'b0000000-0000-0000-0000-000000000001', $$insert into public.reports (target_type, target_id, reason) values ('thread', 'e0000000-0000-0000-0000-000000000001', 'ilegal')$$),
  '23505', 'a_thread_can_be_reported_once_per_person'
);
select is(
  pg_temp.run_as('authenticated', 'b0000000-0000-0000-0000-000000000003', $$insert into public.reports (target_type, target_id, reason) values ('thread', 'e0000000-0000-0000-0000-000000000001', 'spam')$$),
  'ok', 'another_person_can_report_the_same_thread'
);
select is(
  pg_temp.run_as('authenticated', 'b0000000-0000-0000-0000-000000000001', $$insert into public.reports (target_type, target_id, reason) values ('thread', 'e0000000-0000-0000-0000-000000000002', 'spam')$$),
  '23503', 'a_hidden_thread_cannot_be_reported_by_a_regular_person'
);
select is(
  pg_temp.run_as('authenticated', 'b0000000-0000-0000-0000-000000000001', $$insert into public.reports (target_type, target_id, reason) values ('reply', 'f0000000-0000-0000-0000-000000000002', 'spam')$$),
  '23503', 'a_hidden_reply_cannot_be_reported_by_a_regular_person'
);
select is(
  pg_temp.run_as('authenticated', 'b0000000-0000-0000-0000-000000000001', $$insert into public.reports (target_type, target_id, reason) values ('reply', 'f0000000-0000-0000-0000-000000000003', 'spam')$$),
  '23503', 'a_reply_of_a_hidden_thread_cannot_be_reported'
);
select is(
  pg_temp.run_as('authenticated', 'b0000000-0000-0000-0000-000000000001', $$insert into public.reports (target_type, target_id, reason) values ('thread', 'e0000000-0000-0000-0000-000000000009', 'spam')$$),
  '23503', 'an_unknown_thread_cannot_be_reported'
);
select is(
  pg_temp.run_as('authenticated', 'b0000000-0000-0000-0000-000000000001', $$insert into public.reports (target_type, target_id, reason) values ('reply', 'f0000000-0000-0000-0000-000000000009', 'spam')$$),
  '23503', 'an_unknown_reply_cannot_be_reported'
);
select is(
  pg_temp.run_as('authenticated', 'a0000000-0000-0000-0000-000000000001', $$insert into public.reports (target_type, target_id, reason) values ('thread', 'e0000000-0000-0000-0000-000000000002', 'spam')$$),
  'ok', 'admin_can_report_a_hidden_thread'
);
select is(
  pg_temp.run_as('authenticated', 'b0000000-0000-0000-0000-000000000001', $$insert into public.reports (target_type, target_id, reason) values ('game', 'c0000000-0000-0000-0000-000000000001', 'spam')$$),
  'ok', 'games_can_still_be_reported'
);
select is(
  pg_temp.run_as('authenticated', 'b0000000-0000-0000-0000-000000000001', $$insert into public.reports (target_type, target_id, reason) values ('review', 'd0000000-0000-0000-0000-000000000001', 'spam')$$),
  'ok', 'reviews_can_still_be_reported'
);
select is(
  pg_temp.run_as('authenticated', 'b0000000-0000-0000-0000-000000000001', $$insert into public.reports (target_type, target_id, reason) values ('producto', 'e0000000-0000-0000-0000-000000000001', 'spam')$$),
  '23514', 'unknown_types_are_still_rejected'
);
select is(pg_temp.count_as('authenticated', 'a0000000-0000-0000-0000-000000000001', $$select count(*)::int from public.reports where target_type in ('thread', 'reply')$$), 4, 'admin_sees_all_thread_and_reply_reports');
select is(pg_temp.count_as('authenticated', 'b0000000-0000-0000-0000-000000000003', $$select count(*)::int from public.reports where target_type in ('thread', 'reply')$$), 1, 'a_person_only_sees_their_own_reports');
select is(
  pg_temp.run_as('authenticated', 'a0000000-0000-0000-0000-000000000001', $$update public.reports set status = 'resolved', resolved_by = 'a0000000-0000-0000-0000-000000000001', resolved_at = now() where target_type = 'thread' and target_id = 'e0000000-0000-0000-0000-000000000001'$$),
  'ok', 'admin_can_resolve_a_thread_report'
);
delete from public.threads where id = 'e0000000-0000-0000-0000-000000000001';
select is((select count(*)::int from public.reports where target_type = 'reply' and target_id = 'f0000000-0000-0000-0000-000000000001'), 1, 'a_report_survives_when_its_content_is_deleted');
select is((select count(*)::int from public.thread_replies where id = 'f0000000-0000-0000-0000-000000000001'), 0, 'the_reply_was_deleted_with_its_thread');

select * from finish();
rollback;
