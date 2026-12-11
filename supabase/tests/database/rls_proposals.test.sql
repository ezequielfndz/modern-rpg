-- Pruebas de propuestas de juegos, moderación y portadas de usuarios.
-- Se corren con: npx supabase test db

begin;
select plan(36);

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

-- Datos de prueba: un admin y dos usuarios. Juegos: c1 del editor (publicado), c2 pendiente
-- de b1, c3 rechazado de b1, c4 pendiente de b2, c5 propuesta de b1 ya aprobada.
insert into auth.users (id, email) values
  ('a0000000-0000-0000-0000-000000000001', 'admin@test.local'),
  ('b0000000-0000-0000-0000-000000000001', 'user1@test.local'),
  ('b0000000-0000-0000-0000-000000000002', 'user2@test.local');

update public.profiles set role = 'admin' where id = 'a0000000-0000-0000-0000-000000000001';

insert into public.games (id, slug, title, studio, release_year, platforms, genres, rating, review_body)
values ('c0000000-0000-0000-0000-000000000001', 'del-editor-1', 'Del editor', 'Estudio', 2020, array['PC'], array['RPG'], 8, 'Reseña del editor.');

insert into public.games (id, slug, title, studio, release_year, platforms, genres, from_community, status, proposed_by, rejection_reason)
values
  ('c0000000-0000-0000-0000-000000000002', 'pendiente-b1', 'Pendiente', 'Estudio', 2021, array['PC'], array['RPG'], true, 'pending', 'b0000000-0000-0000-0000-000000000001', null),
  ('c0000000-0000-0000-0000-000000000003', 'rechazado-b1', 'Rechazado', 'Estudio', 2021, array['PC'], array['RPG'], true, 'rejected', 'b0000000-0000-0000-0000-000000000001', 'La portada no cumple las reglas.'),
  ('c0000000-0000-0000-0000-000000000004', 'pendiente-b2', 'Pendiente de b2', 'Estudio', 2021, array['PC'], array['RPG'], true, 'pending', 'b0000000-0000-0000-0000-000000000002', null),
  ('c0000000-0000-0000-0000-000000000005', 'aprobado-b1', 'Ya publicado', 'Estudio', 2021, array['PC'], array['RPG'], true, 'published', 'b0000000-0000-0000-0000-000000000001', null);

insert into storage.buckets (id, name, public) values ('covers', 'covers', true) on conflict do nothing;
insert into storage.objects (bucket_id, name) values ('covers', 'fixtures/portada.png');

-- 1. El público ve solo lo publicado (c1 y c5).
select is(
  pg_temp.count_as('anon', null, $$select count(*)::int from public.games where id in ('c0000000-0000-0000-0000-000000000001','c0000000-0000-0000-0000-000000000002','c0000000-0000-0000-0000-000000000003','c0000000-0000-0000-0000-000000000004','c0000000-0000-0000-0000-000000000005')$$),
  2,
  'anon_sees_only_published_games'
);

-- 2. La autora ve sus propuestas en cualquier estado (c1, c5, c2, c3).
select is(
  pg_temp.count_as('authenticated', 'b0000000-0000-0000-0000-000000000001', $$select count(*)::int from public.games where id in ('c0000000-0000-0000-0000-000000000001','c0000000-0000-0000-0000-000000000002','c0000000-0000-0000-0000-000000000003','c0000000-0000-0000-0000-000000000004','c0000000-0000-0000-0000-000000000005')$$),
  4,
  'author_sees_own_proposals_in_any_state'
);

-- 3. Otra persona ve lo publicado y lo suyo (c1, c5, c4).
select is(
  pg_temp.count_as('authenticated', 'b0000000-0000-0000-0000-000000000002', $$select count(*)::int from public.games where id in ('c0000000-0000-0000-0000-000000000001','c0000000-0000-0000-0000-000000000002','c0000000-0000-0000-0000-000000000003','c0000000-0000-0000-0000-000000000004','c0000000-0000-0000-0000-000000000005')$$),
  3,
  'other_user_does_not_see_foreign_pending'
);

-- 4. El admin ve todo.
select is(
  pg_temp.count_as('authenticated', 'a0000000-0000-0000-0000-000000000001', $$select count(*)::int from public.games where id in ('c0000000-0000-0000-0000-000000000001','c0000000-0000-0000-0000-000000000002','c0000000-0000-0000-0000-000000000003','c0000000-0000-0000-0000-000000000004','c0000000-0000-0000-0000-000000000005')$$),
  5,
  'admin_sees_all_games'
);

-- 5. Una persona crea propuestas pendientes a su nombre.
select is(
  pg_temp.run_as('authenticated', 'b0000000-0000-0000-0000-000000000001', $$insert into public.games (slug, title, studio, release_year, platforms, genres, from_community, status, proposed_by, review_body) values ('nueva-propuesta', 'Propuesta', 'Estudio', 2022, array['PC'], array['RPG'], true, 'pending', 'b0000000-0000-0000-0000-000000000001', null)$$),
  'ok',
  'user_can_propose_a_pending_game'
);

-- 6.
select is(
  pg_temp.run_as('authenticated', 'b0000000-0000-0000-0000-000000000001', $$insert into public.games (slug, title, studio, release_year, platforms, genres, from_community, status, proposed_by, review_body) values ('autopublicada', 'Propuesta', 'Estudio', 2022, array['PC'], array['RPG'], true, 'published', 'b0000000-0000-0000-0000-000000000001', null)$$),
  '42501',
  'user_cannot_publish_own_proposal'
);

-- 7.
select is(
  pg_temp.run_as('authenticated', 'b0000000-0000-0000-0000-000000000001', $$insert into public.games (slug, title, studio, release_year, platforms, genres, from_community, status, proposed_by, review_body) values ('a-nombre-ajeno', 'Propuesta', 'Estudio', 2022, array['PC'], array['RPG'], true, 'pending', 'b0000000-0000-0000-0000-000000000002', null)$$),
  '42501',
  'user_cannot_propose_as_someone_else'
);

-- 8.
select is(
  pg_temp.run_as('authenticated', 'b0000000-0000-0000-0000-000000000001', $$insert into public.games (slug, title, studio, release_year, platforms, genres, from_community, status, proposed_by, review_body, rating) values ('con-puntuacion', 'Propuesta', 'Estudio', 2022, array['PC'], array['RPG'], true, 'pending', 'b0000000-0000-0000-0000-000000000001', null, 8)$$),
  '42501',
  'user_cannot_set_editor_rating'
);

-- 9.
select is(
  pg_temp.run_as('authenticated', 'b0000000-0000-0000-0000-000000000001', $$insert into public.games (slug, title, studio, release_year, platforms, genres, from_community, status, proposed_by, review_body, cover_path) values ('portada-ajena', 'Propuesta', 'Estudio', 2022, array['PC'], array['RPG'], true, 'pending', 'b0000000-0000-0000-0000-000000000001', null, 'users/b0000000-0000-0000-0000-000000000002/x.png')$$),
  '42501',
  'user_cannot_use_cover_from_another_folder'
);

-- 10.
select is(
  pg_temp.run_as('authenticated', 'b0000000-0000-0000-0000-000000000001', $$insert into public.games (slug, title, studio, release_year, platforms, genres, from_community, status, proposed_by, review_body, cover_path) values ('portada-propia', 'Propuesta', 'Estudio', 2022, array['PC'], array['RPG'], true, 'pending', 'b0000000-0000-0000-0000-000000000001', null, 'users/b0000000-0000-0000-0000-000000000001/x.png')$$),
  'ok',
  'user_can_use_cover_from_own_folder'
);

-- 11.
select is(
  pg_temp.run_as('anon', null, $$insert into public.games (slug, title, studio, release_year, platforms, genres, from_community, status, proposed_by, review_body) values ('anonimo', 'Propuesta', 'Estudio', 2022, array['PC'], array['RPG'], true, 'pending', 'b0000000-0000-0000-0000-000000000001', null)$$),
  '42501',
  'anon_cannot_propose'
);

-- 12.
do $do$ begin perform pg_temp.run_as('authenticated', 'b0000000-0000-0000-0000-000000000001', $$update public.games set title = 'Editado por su autor' where id = 'c0000000-0000-0000-0000-000000000002'$$); end $do$;
select is(
  (select title from public.games where id = 'c0000000-0000-0000-0000-000000000002'),
  'Editado por su autor',
  'author_can_edit_pending_proposal'
);

-- 13. Corregir una propuesta rechazada la deja pendiente y sin motivo.
do $do$ begin perform pg_temp.run_as('authenticated', 'b0000000-0000-0000-0000-000000000001', $$update public.games set status = 'pending', rejection_reason = null, title = 'Corregida' where id = 'c0000000-0000-0000-0000-000000000003'$$); end $do$;
select is(
  (select status from public.games where id = 'c0000000-0000-0000-0000-000000000003'),
  'pending',
  'editing_a_rejected_proposal_makes_it_pending_again'
);

-- 14.
select is(
  pg_temp.run_as('authenticated', 'b0000000-0000-0000-0000-000000000001', $$update public.games set status = 'published' where id = 'c0000000-0000-0000-0000-000000000002'$$),
  '42501',
  'author_cannot_publish_own_proposal'
);

-- 15. Una propuesta aprobada ya no la edita su autora.
do $do$ begin perform pg_temp.run_as('authenticated', 'b0000000-0000-0000-0000-000000000001', $$update public.games set title = 'Hackeado' where id = 'c0000000-0000-0000-0000-000000000005'$$); end $do$;
select is(
  (select title from public.games where id = 'c0000000-0000-0000-0000-000000000005'),
  'Ya publicado',
  'author_cannot_edit_published_game'
);

-- 16.
do $do$ begin perform pg_temp.run_as('authenticated', 'b0000000-0000-0000-0000-000000000002', $$update public.games set title = 'Hackeado' where id = 'c0000000-0000-0000-0000-000000000002'$$); end $do$;
select is(
  (select title from public.games where id = 'c0000000-0000-0000-0000-000000000002'),
  'Editado por su autor',
  'other_user_cannot_edit_proposal'
);

-- 17.
select is(
  pg_temp.run_as('authenticated', 'b0000000-0000-0000-0000-000000000001', $$update public.games set proposed_by = 'b0000000-0000-0000-0000-000000000002' where id = 'c0000000-0000-0000-0000-000000000002'$$),
  '42501',
  'author_cannot_reassign_proposal'
);

-- 18.
do $do$ begin perform pg_temp.run_as('authenticated', 'a0000000-0000-0000-0000-000000000001', $$update public.games set status = 'published', reviewed_by = 'a0000000-0000-0000-0000-000000000001', reviewed_at = now() where id = 'c0000000-0000-0000-0000-000000000002'$$); end $do$;
select is(
  (select status from public.games where id = 'c0000000-0000-0000-0000-000000000002'),
  'published',
  'admin_can_approve_proposal'
);

-- 19.
select is(
  pg_temp.run_as('authenticated', 'a0000000-0000-0000-0000-000000000001', $$update public.games set status = 'rejected' where id = 'c0000000-0000-0000-0000-000000000004'$$),
  '23514',
  'rejection_requires_a_reason'
);

-- 20.
do $do$ begin perform pg_temp.run_as('authenticated', 'a0000000-0000-0000-0000-000000000001', $$update public.games set status = 'rejected', rejection_reason = 'La portada tiene derechos de autor.', reviewed_by = 'a0000000-0000-0000-0000-000000000001', reviewed_at = now() where id = 'c0000000-0000-0000-0000-000000000004'$$); end $do$;
select is(
  (select rejection_reason from public.games where id = 'c0000000-0000-0000-0000-000000000004'),
  'La portada tiene derechos de autor.',
  'admin_can_reject_with_reason'
);

-- 21.
select is(
  pg_temp.run_as('authenticated', 'a0000000-0000-0000-0000-000000000001', $$update public.games set rejection_reason = 'Motivo suelto sin rechazo' where id = 'c0000000-0000-0000-0000-000000000001'$$),
  '23514',
  'reason_only_allowed_when_rejected'
);

-- 22.
select is(
  pg_temp.run_as('authenticated', 'a0000000-0000-0000-0000-000000000001', $$insert into public.games (slug, title, studio, release_year, platforms, genres) values ('del-editor', 'x', 'x', 2020, array['PC'], array['RPG'])$$),
  '23514',
  'editor_games_still_require_rating_and_review'
);

-- 23.
select is(
  pg_temp.run_as('authenticated', 'a0000000-0000-0000-0000-000000000001', $$insert into public.games (slug, title, studio, release_year, platforms, genres, rating, review_body, status) values ('editor-pendiente', 'x', 'x', 2020, array['PC'], array['RPG'], 5, 'ok', 'pending')$$),
  '23514',
  'editor_games_cannot_be_pending'
);

-- 24.
do $do$ begin perform pg_temp.run_as('authenticated', 'b0000000-0000-0000-0000-000000000001', $$delete from public.games where slug = 'nueva-propuesta'$$); end $do$;
select is(
  (select count(*)::int from public.games where slug = 'nueva-propuesta'),
  0,
  'author_can_withdraw_pending_proposal'
);

-- 25.
do $do$ begin perform pg_temp.run_as('authenticated', 'b0000000-0000-0000-0000-000000000001', $$delete from public.games where id = 'c0000000-0000-0000-0000-000000000005'$$); end $do$;
select is(
  (select count(*)::int from public.games where id = 'c0000000-0000-0000-0000-000000000005'),
  1,
  'author_cannot_delete_published_game'
);

-- 26.
do $do$ begin perform pg_temp.run_as('authenticated', 'b0000000-0000-0000-0000-000000000002', $$delete from public.games where id = 'c0000000-0000-0000-0000-000000000003'$$); end $do$;
select is(
  (select count(*)::int from public.games where id = 'c0000000-0000-0000-0000-000000000003'),
  1,
  'other_user_cannot_delete_proposal'
);

-- 27.
select is(
  pg_temp.run_as('authenticated', 'b0000000-0000-0000-0000-000000000002', $$insert into public.reviews (game_id, body) values ('c0000000-0000-0000-0000-000000000001', 'Una reseña con texto suficiente.')$$),
  'ok',
  'user_can_review_published_game'
);

-- 28. No se puede reseñar un juego que no está publicado, ni el propio.
select is(
  pg_temp.run_as('authenticated', 'b0000000-0000-0000-0000-000000000001', $$insert into public.reviews (game_id, body) values ('c0000000-0000-0000-0000-000000000003', 'Reseña de un juego pendiente.')$$),
  '42501',
  'cannot_review_a_pending_game'
);

-- 29.
select is(
  pg_temp.run_as('authenticated', 'b0000000-0000-0000-0000-000000000002', $$insert into public.favorite_games (category, game_id) values ('historia', 'c0000000-0000-0000-0000-000000000001')$$),
  'ok',
  'user_can_favorite_published_game'
);

-- 30.
select is(
  pg_temp.run_as('authenticated', 'b0000000-0000-0000-0000-000000000002', $$insert into public.favorite_games (category, game_id) values ('mundo', 'c0000000-0000-0000-0000-000000000003')$$),
  '42501',
  'cannot_favorite_a_pending_game'
);

-- 31.
select is(
  pg_temp.run_as('authenticated', 'b0000000-0000-0000-0000-000000000001', $$insert into storage.objects (bucket_id, name) values ('covers', 'users/b0000000-0000-0000-0000-000000000001/a.png')$$),
  'ok',
  'user_can_upload_to_own_folder'
);

-- 32.
select is(
  pg_temp.run_as('authenticated', 'b0000000-0000-0000-0000-000000000001', $$insert into storage.objects (bucket_id, name) values ('covers', 'users/b0000000-0000-0000-0000-000000000002/a.png')$$),
  '42501',
  'user_cannot_upload_to_another_folder'
);

-- 33.
select is(
  pg_temp.run_as('authenticated', 'b0000000-0000-0000-0000-000000000001', $$insert into storage.objects (bucket_id, name) values ('covers', 'raiz.png')$$),
  '42501',
  'user_cannot_upload_outside_users_folder'
);

-- 34. Otra persona no puede mover ni renombrar el archivo ajeno (no falla: no toca nada).
do $do$ begin perform pg_temp.run_as('authenticated', 'b0000000-0000-0000-0000-000000000002', $$update storage.objects set name = 'users/b0000000-0000-0000-0000-000000000002/robado.png' where name = 'users/b0000000-0000-0000-0000-000000000001/a.png'$$); end $do$;
select is(
  (select count(*)::int from storage.objects where name = 'users/b0000000-0000-0000-0000-000000000001/a.png'),
  1,
  'user_cannot_move_another_users_file'
);

-- 35. Quien subió el archivo puede reemplazarlo dentro de su carpeta, pero no sacarlo de ella.
select is(
  pg_temp.run_as('authenticated', 'b0000000-0000-0000-0000-000000000001', $$update storage.objects set name = 'raiz.png' where name = 'users/b0000000-0000-0000-0000-000000000001/a.png'$$),
  '42501',
  'user_cannot_move_own_file_outside_its_folder'
);

-- 36.
select is(
  pg_temp.count_as('anon', null, $$select count(*)::int from storage.objects where bucket_id = 'covers' and name = 'fixtures/portada.png'$$),
  0,
  'covers_cannot_be_listed_by_visitors'
);

select * from finish();
rollback;
