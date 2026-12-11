-- Pruebas de permisos (RLS) de perfiles, juegos y portadas.
-- Se corren con: npx supabase test db

begin;
select plan(14);

-- Ayudantes: ejecutan una sentencia con el rol y el usuario indicados.
-- run_as devuelve 'ok' o el código de error (por ejemplo '42501' = permiso denegado).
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

-- Datos de prueba: un admin, un usuario común, un juego y una portada.
insert into auth.users (id, email) values
  ('a0000000-0000-0000-0000-000000000001', 'admin@test.local'),
  ('b0000000-0000-0000-0000-000000000001', 'user@test.local');

update public.profiles
  set role = 'admin'
  where id = 'a0000000-0000-0000-0000-000000000001';

insert into public.games (id, slug, title, studio, release_year, platforms, genres, rating)
values (
  'c0000000-0000-0000-0000-000000000001', 'juego-de-prueba', 'Juego de prueba',
  'Estudio de prueba', 2020, array['PC'], array['RPG'], 8
);

insert into storage.objects (bucket_id, name) values ('covers', 'fixtures/portada.png');

-- 1. Al registrarse, se crea el perfil con rol "user".
select is(
  (select role from public.profiles where id = 'b0000000-0000-0000-0000-000000000001'),
  'user',
  'new_user_gets_profile'
);

-- 2. Cualquiera puede leer juegos.
select is(
  pg_temp.count_as('anon', null, $$select count(*)::int from public.games where slug = 'juego-de-prueba'$$),
  1,
  'anon_can_read_games'
);

-- 3. Un anónimo no puede crear juegos.
select is(
  pg_temp.run_as('anon', null, $$
    insert into public.games (slug, title, studio, release_year, platforms, genres, rating)
    values ('anon-hack', 'x', 'x', 2020, array['PC'], array['RPG'], 5)
  $$),
  '42501',
  'anon_cannot_insert_game'
);

-- 4. Un usuario común no puede crear juegos.
select is(
  pg_temp.run_as('authenticated', 'b0000000-0000-0000-0000-000000000001', $$
    insert into public.games (slug, title, studio, release_year, platforms, genres, rating)
    values ('user-hack', 'x', 'x', 2020, array['PC'], array['RPG'], 5)
  $$),
  '42501',
  'user_cannot_insert_game'
);

-- 5. Un usuario común no puede editar juegos (la edición no falla: simplemente no toca nada).
do $do$ begin perform pg_temp.run_as('authenticated', 'b0000000-0000-0000-0000-000000000001', $$
  update public.games set title = 'hackeado'
  where id = 'c0000000-0000-0000-0000-000000000001'
$$); end $do$;
select is(
  (select title from public.games where id = 'c0000000-0000-0000-0000-000000000001'),
  'Juego de prueba',
  'user_cannot_update_game'
);

-- 6. Un usuario común no puede borrar juegos.
do $do$ begin perform pg_temp.run_as('authenticated', 'b0000000-0000-0000-0000-000000000001', $$
  delete from public.games where id = 'c0000000-0000-0000-0000-000000000001'
$$); end $do$;
select is(
  (select count(*)::int from public.games where id = 'c0000000-0000-0000-0000-000000000001'),
  1,
  'user_cannot_delete_game'
);

-- 7. El admin puede crear juegos.
select is(
  pg_temp.run_as('authenticated', 'a0000000-0000-0000-0000-000000000001', $$
    insert into public.games (id, slug, title, studio, release_year, platforms, genres, rating)
    values ('c0000000-0000-0000-0000-000000000002', 'otro-juego', 'Otro juego',
            'Estudio', 2021, array['PC'], array['RPG'], 7)
  $$),
  'ok',
  'admin_can_insert_game'
);

-- 8. El admin puede editar juegos.
do $do$ begin perform pg_temp.run_as('authenticated', 'a0000000-0000-0000-0000-000000000001', $$
  update public.games set title = 'Editado'
  where id = 'c0000000-0000-0000-0000-000000000001'
$$); end $do$;
select is(
  (select title from public.games where id = 'c0000000-0000-0000-0000-000000000001'),
  'Editado',
  'admin_can_update_game'
);

-- 9. El admin puede borrar juegos.
do $do$ begin perform pg_temp.run_as('authenticated', 'a0000000-0000-0000-0000-000000000001', $$
  delete from public.games where id = 'c0000000-0000-0000-0000-000000000002'
$$); end $do$;
select is(
  (select count(*)::int from public.games where id = 'c0000000-0000-0000-0000-000000000002'),
  0,
  'admin_can_delete_game'
);

-- 10. Un usuario no puede volverse admin a sí mismo.
select is(
  pg_temp.run_as('authenticated', 'b0000000-0000-0000-0000-000000000001', $$
    update public.profiles set role = 'admin'
    where id = 'b0000000-0000-0000-0000-000000000001'
  $$),
  '42501',
  'user_cannot_make_self_admin'
);

-- 11. Un usuario sí puede cambiar su propio nombre visible.
do $do$ begin perform pg_temp.run_as('authenticated', 'b0000000-0000-0000-0000-000000000001', $$
  update public.profiles set display_name = 'Nuevo nombre'
  where id = 'b0000000-0000-0000-0000-000000000001'
$$); end $do$;
select is(
  (select display_name from public.profiles where id = 'b0000000-0000-0000-0000-000000000001'),
  'Nuevo nombre',
  'user_can_update_own_display_name'
);

-- 12. Las portadas se pueden ver sin cuenta.
select is(
  pg_temp.count_as('anon', null, $$select count(*)::int from storage.objects where bucket_id = 'covers'$$),
  0,
  'covers_cannot_be_listed_by_visitors'
);

-- 13. Un usuario común no puede subir portadas.
select is(
  pg_temp.run_as('authenticated', 'b0000000-0000-0000-0000-000000000001', $$
    insert into storage.objects (bucket_id, name) values ('covers', 'user/hack.png')
  $$),
  '42501',
  'covers_user_cannot_write'
);

-- 14. El admin sí puede subir portadas.
select is(
  pg_temp.run_as('authenticated', 'a0000000-0000-0000-0000-000000000001', $$
    insert into storage.objects (bucket_id, name) values ('covers', 'admin/portada.png')
  $$),
  'ok',
  'covers_admin_can_write'
);

select * from finish();
rollback;
