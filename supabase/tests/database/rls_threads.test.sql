-- Pruebas de hilos (discusiones y sugerencias) y respuestas. Se corren con: npx supabase test db

begin;
select plan(67);

-- Ayudantes: ejecutan una sentencia con el rol y el usuario indicados.
-- run_as devuelve 'ok' o el código de error (42501 = permiso denegado, 23514 = no cumple una regla de la tabla;
-- TH001 = límite de hilos, TH002 = límite de respuestas, TH003 = hilo cerrado, oculto o inexistente, TH004 = juego no publicado).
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

-- Datos de prueba. Admin a1; personas u1, u2, u3. Juegos publicados c1 y c2, y uno pendiente c3.
insert into auth.users (id, email) values
  ('a0000000-0000-0000-0000-000000000001', 'admin@test.local'),
  ('b0000000-0000-0000-0000-000000000001', 'user1@test.local'),
  ('b0000000-0000-0000-0000-000000000002', 'user2@test.local'),
  ('b0000000-0000-0000-0000-000000000003', 'user3@test.local');

update public.profiles set role = 'admin' where id = 'a0000000-0000-0000-0000-000000000001';

insert into public.games (id, slug, title, studio, release_year, platforms, genres, rating, review_body) values
  ('c0000000-0000-0000-0000-000000000001', 'juego-1', 'Uno', 'E', 2020, array['PC'], array['RPG'], 8, 'Reseña del editor.'),
  ('c0000000-0000-0000-0000-000000000002', 'juego-2', 'Dos', 'E', 2020, array['PC'], array['RPG'], 8, 'Reseña del editor.');

insert into public.games (id, slug, title, studio, release_year, platforms, genres, from_community, status, proposed_by)
values ('c0000000-0000-0000-0000-000000000003', 'pendiente', 'Pendiente', 'E', 2021, array['PC'], array['RPG'], true, 'pending', 'b0000000-0000-0000-0000-000000000001');

-- Hilos de partida: T1 (u1, abierto), T2 (u2, sugerencia), T3 (u2, oculto), T4 (u1, cerrado).
insert into public.threads (id, author_id, kind, category, title, body) values
  ('e0000000-0000-0000-0000-000000000001', 'b0000000-0000-0000-0000-000000000001', 'discusion', 'general', 'Hilo uno', 'Cuerpo del hilo uno, largo.'),
  ('e0000000-0000-0000-0000-000000000002', 'b0000000-0000-0000-0000-000000000002', 'sugerencia', null, 'Sugerencia dos', 'Cuerpo de la sugerencia dos.'),
  ('e0000000-0000-0000-0000-000000000003', 'b0000000-0000-0000-0000-000000000002', 'discusion', 'pregunta', 'Hilo tres', 'Cuerpo del hilo tres, largo.'),
  ('e0000000-0000-0000-0000-000000000004', 'b0000000-0000-0000-0000-000000000001', 'discusion', 'guia', 'Hilo cuatro', 'Cuerpo del hilo cuatro, largo.');
update public.threads set hidden = true where id = 'e0000000-0000-0000-0000-000000000003';
update public.threads set closed = true where id = 'e0000000-0000-0000-0000-000000000004';

-- Lectura.
select is(pg_temp.count_as('anon', null, $$select count(*)::int from public.threads$$), 3, 'anyone_sees_threads_that_are_not_hidden');
select is(pg_temp.count_as('authenticated', 'a0000000-0000-0000-0000-000000000001', $$select count(*)::int from public.threads$$), 4, 'admin_sees_hidden_threads_too');
select is(pg_temp.count_as('authenticated', 'b0000000-0000-0000-0000-000000000003', $$select count(*)::int from public.threads$$), 3, 'a_regular_person_does_not_see_hidden_threads');

-- Crear hilos.
select is(
  pg_temp.run_as('authenticated', 'b0000000-0000-0000-0000-000000000001', $$insert into public.threads (kind, category, title, body) values ('discusion', 'general', 'Un título', 'Un cuerpo de más de diez caracteres.')$$),
  'ok', 'a_person_can_open_a_discussion'
);
select is(
  pg_temp.run_as('authenticated', 'b0000000-0000-0000-0000-000000000001', $$insert into public.threads (kind, category, title, body) values ('discusion', 'general', 'Otro título', 'Un cuerpo de más de diez caracteres.')$$),
  'TH001', 'the_fourth_thread_in_24_hours_is_rejected'
);
update public.threads set created_at = now() - interval '25 hours' where author_id = 'b0000000-0000-0000-0000-000000000001';
select is(
  pg_temp.run_as('authenticated', 'b0000000-0000-0000-0000-000000000001', $$insert into public.threads (kind, category, title, body) values ('discusion', 'general', 'Después de un día', 'Un cuerpo de más de diez caracteres.')$$),
  'ok', 'after_24_hours_the_limit_resets'
);
select is(
  pg_temp.run_as('authenticated', 'b0000000-0000-0000-0000-000000000002', $$insert into public.threads (kind, title, body) values ('sugerencia', 'Una sugerencia', 'Me gustaría que el sitio tenga algo más.')$$),
  'ok', 'a_person_can_make_a_suggestion'
);
select is((select count(*)::int from public.threads where kind = 'sugerencia' and status = 'pendiente'), 2, 'suggestions_start_as_pendiente');

-- Reglas de forma (con u3, que no gasta su límite si falla).
select is(pg_temp.run_as('authenticated', 'b0000000-0000-0000-0000-000000000003', $$insert into public.threads (kind, title, body) values ('discusion', 'Sin categoría', 'Un cuerpo de más de diez caracteres.')$$), '23514', 'a_discussion_needs_a_category');
select is(pg_temp.run_as('authenticated', 'b0000000-0000-0000-0000-000000000003', $$insert into public.threads (kind, category, title, body) values ('sugerencia', 'general', 'Con categoría', 'Un cuerpo de más de diez caracteres.')$$), '23514', 'a_suggestion_has_no_category');
select is(pg_temp.run_as('authenticated', 'b0000000-0000-0000-0000-000000000003', $$insert into public.threads (kind, game_id, title, body) values ('sugerencia', 'c0000000-0000-0000-0000-000000000001', 'Con juego', 'Un cuerpo de más de diez caracteres.')$$), '23514', 'a_suggestion_has_no_game');
select is(pg_temp.run_as('authenticated', 'b0000000-0000-0000-0000-000000000003', $$insert into public.threads (kind, category, title, body) values ('discusion', 'general', 'ab', 'Un cuerpo de más de diez caracteres.')$$), '23514', 'a_title_needs_three_characters');
select is(pg_temp.run_as('authenticated', 'b0000000-0000-0000-0000-000000000003', $$insert into public.threads (kind, category, title, body) values ('discusion', 'general', '     ', 'Un cuerpo de más de diez caracteres.')$$), '23514', 'a_blank_title_is_rejected');
select is(pg_temp.run_as('authenticated', 'b0000000-0000-0000-0000-000000000003', $$insert into public.threads (kind, category, title, body) values ('discusion', 'general', 'Cuerpo corto', 'corto')$$), '23514', 'a_short_body_is_rejected');
select is(pg_temp.run_as('authenticated', 'b0000000-0000-0000-0000-000000000003', $$insert into public.threads (kind, category, title, body) values ('discusion', 'general', 'Cuerpo largo', repeat('x', 5001))$$), '23514', 'a_body_over_5000_is_rejected');

-- Columnas que el cliente no puede mandar.
select is(pg_temp.run_as('authenticated', 'b0000000-0000-0000-0000-000000000003', $$insert into public.threads (kind, category, title, body, hidden) values ('discusion', 'general', 'Hilo oculto', 'Un cuerpo de más de diez caracteres.', true)$$), '42501', 'the_client_cannot_set_hidden');
select is(pg_temp.run_as('authenticated', 'b0000000-0000-0000-0000-000000000003', $$insert into public.threads (kind, category, title, body, closed) values ('discusion', 'general', 'Hilo cerrado', 'Un cuerpo de más de diez caracteres.', true)$$), '42501', 'the_client_cannot_set_closed');
select is(pg_temp.run_as('authenticated', 'b0000000-0000-0000-0000-000000000003', $$insert into public.threads (kind, title, body, status) values ('sugerencia', 'Con estado', 'Un cuerpo de más de diez caracteres.', 'hecha')$$), '42501', 'the_client_cannot_set_status');
select is(pg_temp.run_as('authenticated', 'b0000000-0000-0000-0000-000000000003', $$insert into public.threads (author_id, kind, category, title, body) values ('b0000000-0000-0000-0000-000000000001', 'discusion', 'general', 'A nombre ajeno', 'Un cuerpo de más de diez caracteres.')$$), '42501', 'the_client_cannot_post_as_someone_else');
select is(pg_temp.run_as('anon', null, $$insert into public.threads (kind, category, title, body) values ('discusion', 'general', 'Sin sesión', 'Un cuerpo de más de diez caracteres.')$$), '42501', 'anon_cannot_open_threads');

-- Juego asociado.
select is(pg_temp.run_as('authenticated', 'b0000000-0000-0000-0000-000000000003', $$insert into public.threads (kind, category, game_id, title, body) values ('discusion', 'pregunta', 'c0000000-0000-0000-0000-000000000003', 'Juego pendiente', 'Un cuerpo de más de diez caracteres.')$$), 'TH004', 'a_thread_cannot_point_to_an_unpublished_game');
select is(pg_temp.run_as('authenticated', 'b0000000-0000-0000-0000-000000000003', $$insert into public.threads (kind, category, game_id, title, body) values ('discusion', 'pregunta', 'c0000000-0000-0000-0000-0000000000ff', 'Juego inexistente', 'Un cuerpo de más de diez caracteres.')$$), 'TH004', 'a_thread_cannot_point_to_an_unknown_game');
select is(pg_temp.run_as('authenticated', 'b0000000-0000-0000-0000-000000000003', $$insert into public.threads (kind, category, game_id, title, body) values ('discusion', 'pregunta', 'c0000000-0000-0000-0000-000000000001', 'Sobre el juego uno', 'Un cuerpo de más de diez caracteres.')$$), 'ok', 'a_thread_can_point_to_a_published_game');
-- Se le fija un id conocido para las pruebas que siguen.
update public.threads set id = 'e0000000-0000-0000-0000-0000000000a3' where title = 'Sobre el juego uno';

-- Respuestas.
update public.threads set last_activity_at = now() - interval '3 days' where id = 'e0000000-0000-0000-0000-000000000001';
select is(
  pg_temp.run_as('authenticated', 'b0000000-0000-0000-0000-000000000001', $$insert into public.thread_replies (thread_id, body) values ('e0000000-0000-0000-0000-000000000001', 'Una respuesta.')$$),
  'ok', 'a_person_can_reply'
);
select is((select last_activity_at > now() - interval '1 hour' from public.threads where id = 'e0000000-0000-0000-0000-000000000001'), true, 'a_reply_bumps_the_last_activity');
select is(pg_temp.run_as('authenticated', 'b0000000-0000-0000-0000-000000000003', $$insert into public.thread_replies (thread_id, body) values ('e0000000-0000-0000-0000-000000000004', 'Respuesta a un hilo cerrado.')$$), 'TH003', 'a_closed_thread_takes_no_replies');
select is(pg_temp.run_as('authenticated', 'b0000000-0000-0000-0000-000000000003', $$insert into public.thread_replies (thread_id, body) values ('e0000000-0000-0000-0000-000000000003', 'Respuesta a un hilo oculto.')$$), 'TH003', 'a_hidden_thread_takes_no_replies');
select is(pg_temp.run_as('authenticated', 'b0000000-0000-0000-0000-000000000003', $$insert into public.thread_replies (thread_id, body) values ('e0000000-0000-0000-0000-0000000000ff', 'Respuesta a la nada.')$$), 'TH003', 'an_unknown_thread_takes_no_replies');
select is(pg_temp.run_as('anon', null, $$insert into public.thread_replies (thread_id, body) values ('e0000000-0000-0000-0000-000000000001', 'Sin sesión.')$$), '42501', 'anon_cannot_reply');
select is(pg_temp.run_as('authenticated', 'b0000000-0000-0000-0000-000000000003', $$insert into public.thread_replies (thread_id, author_id, body) values ('e0000000-0000-0000-0000-000000000001', 'b0000000-0000-0000-0000-000000000001', 'A nombre ajeno.')$$), '42501', 'the_client_cannot_reply_as_someone_else');
select is(pg_temp.run_as('authenticated', 'b0000000-0000-0000-0000-000000000003', $$insert into public.thread_replies (thread_id, body) values ('e0000000-0000-0000-0000-000000000001', '   ')$$), '23514', 'a_blank_reply_is_rejected');
select is(pg_temp.run_as('authenticated', 'b0000000-0000-0000-0000-000000000003', $$insert into public.thread_replies (thread_id, body) values ('e0000000-0000-0000-0000-000000000001', repeat('x', 3001))$$), '23514', 'a_reply_over_3000_is_rejected');
select is(pg_temp.run_as('authenticated', 'b0000000-0000-0000-0000-000000000003', $$insert into public.thread_replies (thread_id, body, hidden) values ('e0000000-0000-0000-0000-000000000001', 'Con hidden.', true)$$), '42501', 'the_client_cannot_set_hidden_on_a_reply');

-- Límite de respuestas: u2 ya escribió 20 en las últimas 24 horas.
insert into public.thread_replies (thread_id, author_id, body)
select 'e0000000-0000-0000-0000-000000000001', 'b0000000-0000-0000-0000-000000000002', 'Respuesta ' || g from generate_series(1, 20) g;
select is(pg_temp.run_as('authenticated', 'b0000000-0000-0000-0000-000000000002', $$insert into public.thread_replies (thread_id, body) values ('e0000000-0000-0000-0000-000000000001', 'La número 21.')$$), 'TH002', 'the_21st_reply_in_24_hours_is_rejected');
update public.thread_replies set created_at = now() - interval '25 hours' where author_id = 'b0000000-0000-0000-0000-000000000002';
select is(pg_temp.run_as('authenticated', 'b0000000-0000-0000-0000-000000000002', $$insert into public.thread_replies (thread_id, body) values ('e0000000-0000-0000-0000-000000000001', 'Después de un día.')$$), 'ok', 'after_24_hours_the_reply_limit_resets');

-- Visibilidad de respuestas: T1 tiene 1 (u1) + 20 + 1 (u2) = 22.
update public.thread_replies set hidden = true where author_id = 'b0000000-0000-0000-0000-000000000001' and thread_id = 'e0000000-0000-0000-0000-000000000001';
select is(pg_temp.count_as('anon', null, $$select count(*)::int from public.thread_replies where thread_id = 'e0000000-0000-0000-0000-000000000001'$$), 21, 'hidden_replies_are_not_public');
select is(pg_temp.count_as('authenticated', 'a0000000-0000-0000-0000-000000000001', $$select count(*)::int from public.thread_replies where thread_id = 'e0000000-0000-0000-0000-000000000001'$$), 22, 'admin_sees_hidden_replies');
insert into public.thread_replies (thread_id, author_id, body) values ('e0000000-0000-0000-0000-0000000000a3', 'b0000000-0000-0000-0000-000000000003', 'Respuesta de u3 en su hilo.');
update public.threads set hidden = true where id = 'e0000000-0000-0000-0000-0000000000a3';
select is(pg_temp.count_as('anon', null, $$select count(*)::int from public.thread_replies where thread_id = 'e0000000-0000-0000-0000-0000000000a3'$$), 0, 'replies_of_a_hidden_thread_are_not_public');
select is(pg_temp.count_as('authenticated', 'a0000000-0000-0000-0000-000000000001', $$select count(*)::int from public.thread_replies where thread_id = 'e0000000-0000-0000-0000-0000000000a3'$$), 1, 'admin_sees_replies_of_a_hidden_thread');
update public.threads set hidden = false where id = 'e0000000-0000-0000-0000-0000000000a3';

-- Moderación. Quien no es administrador no cambia nada (la política de filas no le deja ver filas para actualizar).
select is(pg_temp.run_as('authenticated', 'b0000000-0000-0000-0000-000000000001', $$update public.threads set closed = true where id = 'e0000000-0000-0000-0000-000000000001'$$), 'ok', 'the_attempt_to_close_is_ignored');
select is((select closed from public.threads where id = 'e0000000-0000-0000-0000-000000000001'), false, 'a_regular_person_cannot_close_a_thread');
select is(pg_temp.run_as('authenticated', 'b0000000-0000-0000-0000-000000000001', $$update public.threads set hidden = true where id = 'e0000000-0000-0000-0000-000000000001'$$), 'ok', 'the_attempt_to_hide_is_ignored');
select is((select hidden from public.threads where id = 'e0000000-0000-0000-0000-000000000001'), false, 'a_regular_person_cannot_hide_a_thread');
select is(pg_temp.run_as('authenticated', 'b0000000-0000-0000-0000-000000000001', $$update public.threads set title = 'Cambiado' where id = 'e0000000-0000-0000-0000-000000000001'$$), '42501', 'nobody_edits_a_thread_through_the_client');
select is(pg_temp.run_as('authenticated', 'a0000000-0000-0000-0000-000000000001', $$update public.threads set closed = true where id = 'e0000000-0000-0000-0000-000000000001'$$), 'ok', 'admin_can_close_a_thread');
select is((select closed from public.threads where id = 'e0000000-0000-0000-0000-000000000001'), true, 'the_thread_is_closed');
select is(pg_temp.run_as('authenticated', 'a0000000-0000-0000-0000-000000000001', $$update public.threads set closed = false where id = 'e0000000-0000-0000-0000-000000000001'$$), 'ok', 'admin_can_reopen_a_thread');
select is(pg_temp.run_as('authenticated', 'a0000000-0000-0000-0000-000000000001', $$update public.threads set status = 'en_estudio' where id = 'e0000000-0000-0000-0000-000000000002'$$), 'ok', 'admin_can_change_a_suggestion_status');
select is(pg_temp.run_as('authenticated', 'a0000000-0000-0000-0000-000000000001', $$update public.threads set status = 'hecha' where id = 'e0000000-0000-0000-0000-000000000001'$$), '23514', 'a_discussion_has_no_status');
select is(pg_temp.run_as('authenticated', 'b0000000-0000-0000-0000-000000000002', $$update public.threads set status = 'hecha' where id = 'e0000000-0000-0000-0000-000000000002'$$), 'ok', 'the_attempt_to_change_the_status_is_ignored');
select is((select status from public.threads where id = 'e0000000-0000-0000-0000-000000000002'), 'en_estudio', 'the_author_cannot_change_the_status_of_their_suggestion');
select is(pg_temp.run_as('authenticated', 'a0000000-0000-0000-0000-000000000001', $$update public.thread_replies set hidden = true where author_id = 'b0000000-0000-0000-0000-000000000002' and body = 'Respuesta 1'$$), 'ok', 'admin_can_hide_a_reply');
select is(pg_temp.run_as('authenticated', 'b0000000-0000-0000-0000-000000000003', $$update public.thread_replies set hidden = true where body = 'Respuesta 2'$$), 'ok', 'the_attempt_to_hide_a_reply_is_ignored');
select is((select hidden from public.thread_replies where body = 'Respuesta 2'), false, 'a_regular_person_cannot_hide_a_reply');

-- Borrar.
select is(pg_temp.run_as('authenticated', 'b0000000-0000-0000-0000-000000000003', $$delete from public.threads where id = 'e0000000-0000-0000-0000-000000000001'$$), 'ok', 'deleting_someone_elses_thread_does_nothing');
select is((select count(*)::int from public.threads where id = 'e0000000-0000-0000-0000-000000000001'), 1, 'the_thread_is_still_there');
select is(pg_temp.run_as('authenticated', 'b0000000-0000-0000-0000-000000000001', $$delete from public.threads where id = 'e0000000-0000-0000-0000-000000000001'$$), 'ok', 'the_author_can_delete_their_thread');
select is((select count(*)::int from public.threads where id = 'e0000000-0000-0000-0000-000000000001') + (select count(*)::int from public.thread_replies where thread_id = 'e0000000-0000-0000-0000-000000000001'), 0, 'deleting_a_thread_deletes_its_replies');
select is(pg_temp.run_as('authenticated', 'a0000000-0000-0000-0000-000000000001', $$delete from public.threads where id = 'e0000000-0000-0000-0000-000000000002'$$), 'ok', 'admin_can_delete_any_thread');
select is((select count(*)::int from public.threads where id = 'e0000000-0000-0000-0000-000000000002'), 0, 'the_suggestion_is_gone');
insert into public.thread_replies (id, thread_id, author_id, body) values ('f0000000-0000-0000-0000-000000000001', 'e0000000-0000-0000-0000-0000000000a3', 'b0000000-0000-0000-0000-000000000002', 'Respuesta de u2.');
select is(pg_temp.run_as('authenticated', 'b0000000-0000-0000-0000-000000000003', $$delete from public.thread_replies where id = 'f0000000-0000-0000-0000-000000000001'$$), 'ok', 'the_thread_author_cannot_delete_replies_of_others');
select is((select count(*)::int from public.thread_replies where id = 'f0000000-0000-0000-0000-000000000001'), 1, 'the_reply_is_still_there');
select is(pg_temp.run_as('authenticated', 'b0000000-0000-0000-0000-000000000002', $$delete from public.thread_replies where id = 'f0000000-0000-0000-0000-000000000001'$$), 'ok', 'a_person_can_delete_their_reply');
select is((select count(*)::int from public.thread_replies where id = 'f0000000-0000-0000-0000-000000000001'), 0, 'the_reply_is_gone');

-- Integridad.
delete from public.games where id = 'c0000000-0000-0000-0000-000000000001';
select is((select game_id from public.threads where id = 'e0000000-0000-0000-0000-0000000000a3'), null, 'deleting_a_game_keeps_the_thread_without_a_game');
delete from auth.users where id = 'b0000000-0000-0000-0000-000000000002';
select is((select count(*)::int from public.threads where author_id = 'b0000000-0000-0000-0000-000000000002') + (select count(*)::int from public.thread_replies where author_id = 'b0000000-0000-0000-0000-000000000002'), 0, 'deleting_an_account_deletes_its_threads_and_replies');
select is(has_table_privilege('anon', 'public.threads', 'insert') or has_table_privilege('anon', 'public.threads', 'update') or has_table_privilege('anon', 'public.threads', 'delete') or has_table_privilege('anon', 'public.thread_replies', 'insert'), false, 'anon_has_no_write_privileges');

select * from finish();
rollback;
