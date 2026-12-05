-- Pruebas de insignias manuales (beta tester). Se corren con: npx supabase test db

begin;
select plan(12);

-- Ayudantes: ejecutan una sentencia con el rol y el usuario indicados.
-- run_as devuelve 'ok' o el código de error (42501 = permiso denegado,
-- 23505 = duplicado; BD001 = insignia que no es tuya, BD002 = fondo bloqueado o inexistente).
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

insert into auth.users (id, email) values
  ('b0000000-0000-0000-0000-000000000001', 'u1@test.local'),
  ('b0000000-0000-0000-0000-000000000002', 'u2@test.local');

-- Catálogo.
select ok((select manual from public.badges where slug = 'beta_tester'), 'beta_tester_is_a_manual_badge');
select is((select background from public.badges where slug = 'beta_tester'), 'plano', 'beta_tester_unlocks_the_plano_background');
select is((select count(*)::int from public.badges where manual), 1, 'only_beta_tester_is_manual_for_now');

-- award_badges() no la reparte nunca.
select public.award_badges();
select is((select count(*)::int from public.user_badges where badge_slug = 'beta_tester'), 0, 'award_badges_never_grants_beta_tester');

-- Nadie se la da desde el cliente.
select is(
  pg_temp.run_as('authenticated', 'b0000000-0000-0000-0000-000000000001', $$insert into public.user_badges (user_id, badge_slug) values ('b0000000-0000-0000-0000-000000000001', 'beta_tester')$$),
  '42501', 'user_cannot_give_themselves_beta_tester'
);
select is(
  pg_temp.run_as('authenticated', 'b0000000-0000-0000-0000-000000000001', $$update public.profiles set featured_badge = 'beta_tester' where id = 'b0000000-0000-0000-0000-000000000001'$$),
  'BD001', 'user_cannot_feature_beta_tester_without_having_it'
);
select is(
  pg_temp.run_as('authenticated', 'b0000000-0000-0000-0000-000000000001', $$update public.profiles set background = 'plano' where id = 'b0000000-0000-0000-0000-000000000001'$$),
  'BD002', 'plano_is_locked_without_beta_tester'
);

-- Entregada a mano (como se hace desde el SQL Editor).
insert into public.user_badges (user_id, badge_slug) values ('b0000000-0000-0000-0000-000000000001', 'beta_tester');
select is(
  pg_temp.run_as('authenticated', 'b0000000-0000-0000-0000-000000000001', $$update public.profiles set featured_badge = 'beta_tester', background = 'plano' where id = 'b0000000-0000-0000-0000-000000000001'$$),
  'ok', 'owner_can_feature_it_and_use_its_background'
);
select public.award_badges();
select is((select count(*)::int from public.user_badges where badge_slug = 'beta_tester'), 1, 'award_badges_leaves_manual_badges_alone');

-- Quitada a mano: el perfil se limpia solo.
delete from public.user_badges where user_id = 'b0000000-0000-0000-0000-000000000001' and badge_slug = 'beta_tester';
select is((select featured_badge from public.profiles where id = 'b0000000-0000-0000-0000-000000000001'), null, 'removing_the_badge_clears_the_featured_badge');
select is((select background from public.profiles where id = 'b0000000-0000-0000-0000-000000000001'), 'pergamino', 'removing_the_badge_resets_its_background');

-- Si usaba otro fondo y otra insignia, no se toca.
insert into public.user_badges (user_id, badge_slug) values
  ('b0000000-0000-0000-0000-000000000002', 'beta_tester'),
  ('b0000000-0000-0000-0000-000000000002', 'pionero')
  on conflict do nothing;
update public.profiles set featured_badge = 'pionero', background = 'pergamino_dorado' where id = 'b0000000-0000-0000-0000-000000000002';
delete from public.user_badges where user_id = 'b0000000-0000-0000-0000-000000000002' and badge_slug = 'beta_tester';
select is((select featured_badge || '/' || background from public.profiles where id = 'b0000000-0000-0000-0000-000000000002'), 'pionero/pergamino_dorado', 'removing_one_badge_does_not_touch_other_choices');

select * from finish();
rollback;
