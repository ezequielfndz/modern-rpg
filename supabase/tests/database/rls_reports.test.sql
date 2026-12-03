-- Pruebas de reportes de contenido. Se corren con: npx supabase test db

begin;
select plan(33);

-- Ayudantes: ejecutan una sentencia con el rol y el usuario indicados.
-- run_as devuelve 'ok' o el código de error (42501 = permiso denegado,
-- 23505 = duplicado, 23503 = no existe, 23514 = no cumple una regla de la tabla).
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


-- Datos de prueba: un admin y dos usuarios. Juego c1 publicado, c2 propuesta pendiente de b1, una reseña de b2 sobre c1.
insert into auth.users (id, email) values
  ('a0000000-0000-0000-0000-000000000001', 'admin@test.local'),
  ('b0000000-0000-0000-0000-000000000001', 'user1@test.local'),
  ('b0000000-0000-0000-0000-000000000002', 'user2@test.local');

update public.profiles set role = 'admin' where id = 'a0000000-0000-0000-0000-000000000001';

insert into public.games (id, slug, title, studio, release_year, platforms, genres, rating, review_body)
values ('c0000000-0000-0000-0000-000000000001', 'del-editor-1', 'Del editor', 'Estudio', 2020, array['PC'], array['RPG'], 8, 'Reseña del editor.');

insert into public.games (id, slug, title, studio, release_year, platforms, genres, from_community, status, proposed_by)
values ('c0000000-0000-0000-0000-000000000002', 'pendiente-b1', 'Pendiente', 'Estudio', 2021, array['PC'], array['RPG'], true, 'pending', 'b0000000-0000-0000-0000-000000000001');

insert into public.reviews (id, game_id, user_id, rating, body)
values ('d0000000-0000-0000-0000-000000000001', 'c0000000-0000-0000-0000-000000000001', 'b0000000-0000-0000-0000-000000000002', 7, 'Una reseña de prueba con más de veinte caracteres.');

-- 1.
select is(
  pg_temp.run_as('anon', null, $$insert into public.reports (target_type, target_id, reason) values ('game', 'c0000000-0000-0000-0000-000000000001', 'spam')$$),
  '42501',
  'anon_cannot_report'
);

-- 2.
select is(
  pg_temp.run_as('authenticated', 'b0000000-0000-0000-0000-000000000001', $$insert into public.reports (target_type, target_id, reason) values ('game', 'c0000000-0000-0000-0000-000000000001', 'spam')$$),
  'ok',
  'user_can_report_a_published_game'
);

-- 3.
select is(
  pg_temp.run_as('authenticated', 'b0000000-0000-0000-0000-000000000001', $$insert into public.reports (target_type, target_id, reason) values ('game', 'c0000000-0000-0000-0000-000000000001', 'spam')$$),
  '23505',
  'same_user_cannot_report_same_target_twice'
);

-- 4.
select is(
  pg_temp.run_as('authenticated', 'b0000000-0000-0000-0000-000000000002', $$insert into public.reports (target_type, target_id, reason) values ('game', 'c0000000-0000-0000-0000-000000000001', 'spam')$$),
  'ok',
  'another_user_can_report_the_same_game'
);

-- 5.
select is(
  pg_temp.run_as('authenticated', 'b0000000-0000-0000-0000-000000000001', $$insert into public.reports (target_type, target_id, reason) values ('review', 'd0000000-0000-0000-0000-000000000001', 'ilegal')$$),
  'ok',
  'user_can_report_a_review'
);

-- 6.
select is(
  pg_temp.run_as('authenticated', 'b0000000-0000-0000-0000-000000000001', $$insert into public.reports (target_type, target_id, reason) values ('review', 'd0000000-0000-0000-0000-000000000001', 'otro')$$),
  '23505',
  'same_user_cannot_report_same_review_twice'
);

-- 7.
select is(
  pg_temp.run_as('authenticated', 'b0000000-0000-0000-0000-000000000001', $$insert into public.reports (target_type, target_id, reason) values ('game', 'c0000000-0000-0000-0000-000000000009', 'spam')$$),
  '23503',
  'cannot_report_nonexistent_game'
);

-- 8.
select is(
  pg_temp.run_as('authenticated', 'b0000000-0000-0000-0000-000000000001', $$insert into public.reports (target_type, target_id, reason) values ('review', 'd0000000-0000-0000-0000-000000000009', 'spam')$$),
  '23503',
  'cannot_report_nonexistent_review'
);

-- 9.
select is(
  pg_temp.run_as('authenticated', 'b0000000-0000-0000-0000-000000000002', $$insert into public.reports (target_type, target_id, reason) values ('game', 'c0000000-0000-0000-0000-000000000002', 'derechos')$$),
  '23503',
  'cannot_report_foreign_pending_game'
);

-- 10.
select is(
  pg_temp.run_as('authenticated', 'b0000000-0000-0000-0000-000000000001', $$insert into public.reports (target_type, target_id, reason) values ('game', 'c0000000-0000-0000-0000-000000000002', 'derechos')$$),
  'ok',
  'author_can_report_own_pending_game_visible_to_them'
);

-- 11.
select is(
  pg_temp.run_as('authenticated', 'b0000000-0000-0000-0000-000000000002', $$insert into public.reports (target_type, target_id, reason) values ('review', 'd0000000-0000-0000-0000-000000000001', 'inventado')$$),
  '23514',
  'invalid_reason_rejected'
);

-- 12.
select is(
  pg_temp.run_as('authenticated', 'b0000000-0000-0000-0000-000000000002', $$insert into public.reports (target_type, target_id, reason) values ('producto', 'c0000000-0000-0000-0000-000000000001', 'spam')$$),
  '23514',
  'invalid_target_type_rejected'
);

-- 13.
select is(
  pg_temp.run_as('authenticated', 'b0000000-0000-0000-0000-000000000002', $$insert into public.reports (target_type, target_id, reason, details) values ('game', 'c0000000-0000-0000-0000-000000000001', 'otro', 'aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa')$$),
  '23514',
  'details_over_500_rejected'
);

-- 14.
select is(
  pg_temp.run_as('authenticated', 'b0000000-0000-0000-0000-000000000002', $$insert into public.reports (target_type, target_id, reason, details) values ('game', 'c0000000-0000-0000-0000-000000000001', 'otro', '')$$),
  '23514',
  'empty_details_rejected'
);

-- 15.
select is(
  pg_temp.run_as('authenticated', 'b0000000-0000-0000-0000-000000000002', $$insert into public.reports (target_type, target_id, reason, details) values ('review', 'd0000000-0000-0000-0000-000000000001', 'otro', 'Es una reseña que insulta.')$$),
  'ok',
  'details_are_saved'
);

-- 16.
select is(
  pg_temp.run_as('authenticated', 'b0000000-0000-0000-0000-000000000002', $$insert into public.reports (reporter_id, target_type, target_id, reason) values ('b0000000-0000-0000-0000-000000000001', 'review', 'd0000000-0000-0000-0000-000000000001', 'spam')$$),
  '42501',
  'cannot_report_as_someone_else'
);

-- 17.
select is(
  pg_temp.run_as('authenticated', 'a0000000-0000-0000-0000-000000000001', $$insert into public.reports (target_type, target_id, reason, status, resolved_at) values ('game', 'c0000000-0000-0000-0000-000000000001', 'spam', 'resolved', now())$$),
  '42501',
  'cannot_create_an_already_resolved_report'
);

-- 18.
select is(
  pg_temp.count_as('authenticated', 'b0000000-0000-0000-0000-000000000001', $$select count(*)::int from public.reports$$),
  3,
  'user_sees_only_own_reports'
);

-- 19.
select is(
  pg_temp.count_as('authenticated', 'b0000000-0000-0000-0000-000000000002', $$select count(*)::int from public.reports$$),
  2,
  'other_user_sees_only_own_reports'
);

-- 20.
select is(
  pg_temp.count_as('authenticated', 'a0000000-0000-0000-0000-000000000001', $$select count(*)::int from public.reports$$),
  5,
  'admin_sees_all_reports'
);

-- 21.
select is(
  pg_temp.run_as('anon', null, $$select count(*) from public.reports$$),
  '42501',
  'anon_cannot_read_reports'
);

-- 22. La política deja la sentencia sin filas: no da error, pero no cambia nada (lo comprueba la prueba siguiente).
select is(
  pg_temp.run_as('authenticated', 'b0000000-0000-0000-0000-000000000001', $$update public.reports set status = 'dismissed', resolved_at = now() where reporter_id = 'b0000000-0000-0000-0000-000000000001'$$),
  'ok',
  'reporter_resolve_attempt_changes_no_rows'
);

-- 23.
select is(
  pg_temp.run_as('authenticated', 'b0000000-0000-0000-0000-000000000001', $$update public.reports set reason = 'otro' where reporter_id = 'b0000000-0000-0000-0000-000000000001'$$),
  '42501',
  'reporter_cannot_edit_reason'
);

-- 24.
select is(
  pg_temp.count_as('authenticated', 'b0000000-0000-0000-0000-000000000001', $$select count(*)::int from public.reports where status = 'open'$$),
  3,
  'reporter_reports_remain_open'
);

-- 25.
select is(
  pg_temp.run_as('authenticated', 'a0000000-0000-0000-0000-000000000001', $$update public.reports set status = 'resolved', resolved_by = 'a0000000-0000-0000-0000-000000000001', resolved_at = now() where reporter_id = 'b0000000-0000-0000-0000-000000000001' and target_id = 'c0000000-0000-0000-0000-000000000001'$$),
  'ok',
  'admin_can_resolve'
);

-- 26.
select is(
  pg_temp.count_as('authenticated', 'a0000000-0000-0000-0000-000000000001', $$select count(*)::int from public.reports where status = 'resolved' and resolved_by = 'a0000000-0000-0000-0000-000000000001' and resolved_at is not null$$),
  1,
  'resolution_is_recorded'
);

-- 27.
select is(
  pg_temp.run_as('authenticated', 'a0000000-0000-0000-0000-000000000001', $$update public.reports set status = 'dismissed' where reporter_id = 'b0000000-0000-0000-0000-000000000002' and target_id = 'c0000000-0000-0000-0000-000000000001'$$),
  '23514',
  'resolving_requires_a_date'
);

-- 28.
select is(
  pg_temp.run_as('authenticated', 'a0000000-0000-0000-0000-000000000001', $$update public.reports set status = 'dismissed', resolved_by = 'a0000000-0000-0000-0000-000000000001', resolved_at = now() where reporter_id = 'b0000000-0000-0000-0000-000000000002' and target_id = 'c0000000-0000-0000-0000-000000000001'$$),
  'ok',
  'admin_can_dismiss'
);

-- 29.
select is(
  pg_temp.run_as('authenticated', 'a0000000-0000-0000-0000-000000000001', $$update public.reports set status = 'open' where reporter_id = 'b0000000-0000-0000-0000-000000000002' and target_id = 'c0000000-0000-0000-0000-000000000001'$$),
  '23514',
  'reopening_requires_clearing_the_date'
);

-- 30.
select is(
  pg_temp.run_as('authenticated', 'a0000000-0000-0000-0000-000000000001', $$update public.reports set reason = 'otro' where target_id = 'c0000000-0000-0000-0000-000000000001'$$),
  '42501',
  'admin_cannot_rewrite_the_content_of_a_report'
);

-- 31.
select is(
  pg_temp.run_as('authenticated', 'b0000000-0000-0000-0000-000000000001', $$delete from public.reports$$),
  '42501',
  'user_cannot_delete_reports'
);

-- 32.
select is(
  pg_temp.run_as('authenticated', 'a0000000-0000-0000-0000-000000000001', $$delete from public.reports$$),
  '42501',
  'admin_cannot_delete_reports'
);

-- 33. Si se borra la cuenta de quien reportó, se borran sus reportes.
delete from public.profiles where id = 'b0000000-0000-0000-0000-000000000002';
select is(
  (select count(*)::int from public.reports where reporter_id = 'b0000000-0000-0000-0000-000000000002'),
  0,
  'deleting_the_reporter_deletes_their_reports'
);

select * from finish();
rollback;