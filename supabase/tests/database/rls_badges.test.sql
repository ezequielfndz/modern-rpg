-- Pruebas de insignias y personalización del perfil. Se corren con: npx supabase test db

begin;
select plan(29);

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

-- Datos de prueba: u1..u5 (u5 se crea "tarde"), g1..g9 publicados.
insert into auth.users (id, email) values
  ('b0000000-0000-0000-0000-000000000001', 'u1@test.local'),
  ('b0000000-0000-0000-0000-000000000002', 'u2@test.local'),
  ('b0000000-0000-0000-0000-000000000003', 'u3@test.local'),
  ('b0000000-0000-0000-0000-000000000004', 'u4@test.local'),
  ('b0000000-0000-0000-0000-000000000005', 'u5@test.local');

update public.profiles set created_at = timestamptz '2026-12-01 12:00:00-03'
  where id in ('b0000000-0000-0000-0000-000000000001', 'b0000000-0000-0000-0000-000000000002', 'b0000000-0000-0000-0000-000000000003', 'b0000000-0000-0000-0000-000000000004');
update public.profiles set created_at = timestamptz '2027-02-01 12:00:00-03' where id = 'b0000000-0000-0000-0000-000000000005';

insert into public.games (id, slug, title, studio, release_year, platforms, genres, rating, review_body)
select ('c0000000-0000-0000-0000-00000000000' || n)::uuid, 'juego-' || n, 'Juego ' || n, 'E', 2020, array['PC'], array['RPG'], 8, 'Reseña del editor.'
from generate_series(1, 9) as n;

-- Juegos de la comunidad: aprobado (u1), pendiente (u3), rechazado (u4).
insert into public.games (id, slug, title, studio, release_year, platforms, genres, from_community, status, proposed_by, rejection_reason) values
  ('c0000000-0000-0000-0000-0000000000a1', 'propuesto-ok', 'Propuesto OK', 'E', 2021, array['PC'], array['RPG'], true, 'published', 'b0000000-0000-0000-0000-000000000001', null),
  ('c0000000-0000-0000-0000-0000000000a2', 'propuesto-pend', 'Propuesto pendiente', 'E', 2021, array['PC'], array['RPG'], true, 'pending', 'b0000000-0000-0000-0000-000000000003', null),
  ('c0000000-0000-0000-0000-0000000000a3', 'propuesto-rech', 'Propuesto rechazado', 'E', 2021, array['PC'], array['RPG'], true, 'rejected', 'b0000000-0000-0000-0000-000000000004', 'Motivo de prueba');

-- Reseñas. u1: g1 y g9 (esta gana una semana). u2: cinco. u3: solo sobre un juego pendiente. u4: g6, g7, g8 (gana tres semanas).
insert into public.reviews (id, game_id, user_id, rating, body, created_at) values
  ('d0000000-0000-0000-0000-000000000011', 'c0000000-0000-0000-0000-000000000001', 'b0000000-0000-0000-0000-000000000001', 7, 'Reseña de u1 sobre juego uno con texto largo.', now()),
  ('d0000000-0000-0000-0000-000000000019', 'c0000000-0000-0000-0000-000000000009', 'b0000000-0000-0000-0000-000000000001', 7, 'Reseña de u1 sobre juego nueve con texto largo.', now() - interval '35 days'),
  ('d0000000-0000-0000-0000-000000000021', 'c0000000-0000-0000-0000-000000000001', 'b0000000-0000-0000-0000-000000000002', 7, 'Reseña de u2 sobre juego uno con texto largo.', now()),
  ('d0000000-0000-0000-0000-000000000022', 'c0000000-0000-0000-0000-000000000002', 'b0000000-0000-0000-0000-000000000002', 7, 'Reseña de u2 sobre juego dos con texto largo.', now()),
  ('d0000000-0000-0000-0000-000000000023', 'c0000000-0000-0000-0000-000000000003', 'b0000000-0000-0000-0000-000000000002', 7, 'Reseña de u2 sobre juego tres con texto largo.', now()),
  ('d0000000-0000-0000-0000-000000000024', 'c0000000-0000-0000-0000-000000000004', 'b0000000-0000-0000-0000-000000000002', 7, 'Reseña de u2 sobre juego cuatro con texto largo.', now()),
  ('d0000000-0000-0000-0000-000000000025', 'c0000000-0000-0000-0000-000000000005', 'b0000000-0000-0000-0000-000000000002', 7, 'Reseña de u2 sobre juego cinco con texto largo.', now()),
  ('d0000000-0000-0000-0000-000000000031', 'c0000000-0000-0000-0000-0000000000a2', 'b0000000-0000-0000-0000-000000000003', 7, 'Reseña de u3 sobre un juego pendiente con texto.', now()),
  ('d0000000-0000-0000-0000-000000000046', 'c0000000-0000-0000-0000-000000000006', 'b0000000-0000-0000-0000-000000000004', 7, 'Reseña de u4 sobre juego seis con texto largo.', now() - interval '14 days'),
  ('d0000000-0000-0000-0000-000000000047', 'c0000000-0000-0000-0000-000000000007', 'b0000000-0000-0000-0000-000000000004', 7, 'Reseña de u4 sobre juego siete con texto largo.', now() - interval '21 days'),
  ('d0000000-0000-0000-0000-000000000048', 'c0000000-0000-0000-0000-000000000008', 'b0000000-0000-0000-0000-000000000004', 7, 'Reseña de u4 sobre juego ocho con texto largo.', now() - interval '28 days');

-- Votos de semanas pasadas (se cargan sin el trigger, que solo deja votar en la semana actual).
alter table public.review_votes disable trigger user;
insert into public.review_votes (voter_id, review_id, week_start) values
  ('b0000000-0000-0000-0000-000000000002', 'd0000000-0000-0000-0000-000000000046', public.week_start(now() - interval '14 days')),
  ('b0000000-0000-0000-0000-000000000002', 'd0000000-0000-0000-0000-000000000047', public.week_start(now() - interval '21 days')),
  ('b0000000-0000-0000-0000-000000000002', 'd0000000-0000-0000-0000-000000000048', public.week_start(now() - interval '28 days')),
  ('b0000000-0000-0000-0000-000000000002', 'd0000000-0000-0000-0000-000000000019', public.week_start(now() - interval '35 days'));
alter table public.review_votes enable trigger user;

-- Favoritos: u2 en las cuatro categorías, u1 en tres.
insert into public.favorite_games (user_id, category, game_id)
select 'b0000000-0000-0000-0000-000000000002', c, 'c0000000-0000-0000-0000-000000000001'
from unnest(array['historia', 'jugabilidad', 'banda_sonora', 'mundo']) as c;
insert into public.favorite_games (user_id, category, game_id)
select 'b0000000-0000-0000-0000-000000000001', c, 'c0000000-0000-0000-0000-000000000001'
from unnest(array['historia', 'jugabilidad', 'banda_sonora']) as c;

-- Catálogo y permisos.
select is(pg_temp.count_as('anon', null, $$select count(*)::int from public.badges$$), 9, 'anyone_can_read_the_catalog');
select is(
  pg_temp.run_as('authenticated', 'b0000000-0000-0000-0000-000000000001', $$update public.badges set name = 'X'$$),
  '42501', 'catalog_cannot_be_edited_from_the_client'
);
select is(
  pg_temp.run_as('authenticated', 'b0000000-0000-0000-0000-000000000001', $$insert into public.user_badges (user_id, badge_slug) values ('b0000000-0000-0000-0000-000000000001', 'corona')$$),
  '42501', 'user_badges_cannot_be_written_from_the_client'
);
select is(
  pg_temp.run_as('authenticated', 'b0000000-0000-0000-0000-000000000001', $$delete from public.user_badges$$),
  '42501', 'user_badges_cannot_be_deleted_from_the_client'
);
select is(pg_temp.run_as('anon', null, $$select public.award_badges()$$), '42501', 'visitors_cannot_run_award_badges');

-- Otorgar (la migración ya la corrió una vez; las pruebas arrancan con una ejecución limpia).
select public.award_badges();

select ok(exists (select 1 from public.user_badges where user_id = 'b0000000-0000-0000-0000-000000000001' and badge_slug = 'primera_resena'), 'first_review_badge');
select ok(not exists (select 1 from public.user_badges where user_id = 'b0000000-0000-0000-0000-000000000001' and badge_slug = 'cronista'), 'two_reviews_are_not_enough_for_cronista');
select ok(exists (select 1 from public.user_badges where user_id = 'b0000000-0000-0000-0000-000000000002' and badge_slug = 'cronista'), 'five_reviews_give_cronista');
select ok(exists (select 1 from public.user_badges where user_id = 'b0000000-0000-0000-0000-000000000001' and badge_slug = 'cartografia'), 'approved_proposal_gives_cartografia');
select ok(not exists (select 1 from public.user_badges where user_id = 'b0000000-0000-0000-0000-000000000003' and badge_slug = 'cartografia'), 'pending_proposal_does_not_count');
select ok(not exists (select 1 from public.user_badges where user_id = 'b0000000-0000-0000-0000-000000000004' and badge_slug = 'cartografia'), 'rejected_proposal_does_not_count');
select ok(exists (select 1 from public.user_badges where user_id = 'b0000000-0000-0000-0000-000000000002' and badge_slug = 'cuatro_estrellas'), 'four_favorite_categories_give_cuatro_estrellas');
select ok(not exists (select 1 from public.user_badges where user_id = 'b0000000-0000-0000-0000-000000000001' and badge_slug = 'cuatro_estrellas'), 'three_favorite_categories_are_not_enough');
select ok(exists (select 1 from public.user_badges where user_id = 'b0000000-0000-0000-0000-000000000004' and badge_slug = 'resena_semana'), 'winning_a_week_gives_resena_semana');
select ok(exists (select 1 from public.user_badges where user_id = 'b0000000-0000-0000-0000-000000000004' and badge_slug = 'leyenda_semanal'), 'winning_three_weeks_gives_leyenda_semanal');
select ok(exists (select 1 from public.user_badges where user_id = 'b0000000-0000-0000-0000-000000000001' and badge_slug = 'resena_semana') and not exists (select 1 from public.user_badges where user_id = 'b0000000-0000-0000-0000-000000000001' and badge_slug = 'leyenda_semanal'), 'one_win_gives_only_resena_semana');
select is((select count(*)::int from public.user_badges where user_id = 'b0000000-0000-0000-0000-000000000003' and badge_slug <> 'pionero'), 0, 'reviews_of_unpublished_games_give_nothing');
select ok(exists (select 1 from public.user_badges where user_id = 'b0000000-0000-0000-0000-000000000001' and badge_slug = 'pionero'), 'old_account_gives_pionero');
select ok(not exists (select 1 from public.user_badges where user_id = 'b0000000-0000-0000-0000-000000000005' and badge_slug = 'pionero'), 'new_account_does_not_get_pionero');

-- Repetible y sin quitar nada.
create temp table before_count as select count(*)::int as n from public.user_badges;
select public.award_badges();
select is((select count(*)::int from public.user_badges), (select n from before_count), 'award_badges_is_repeatable');
delete from public.reviews where user_id = 'b0000000-0000-0000-0000-000000000001';
select public.award_badges();
select ok(exists (select 1 from public.user_badges where user_id = 'b0000000-0000-0000-0000-000000000001' and badge_slug = 'primera_resena'), 'badges_are_not_taken_away_when_data_is_deleted');

-- Elegir insignia y fondo.
select is(
  pg_temp.run_as('authenticated', 'b0000000-0000-0000-0000-000000000001', $$update public.profiles set featured_badge = 'primera_resena' where id = 'b0000000-0000-0000-0000-000000000001'$$),
  'ok', 'user_can_feature_an_earned_badge'
);
select is(
  pg_temp.run_as('authenticated', 'b0000000-0000-0000-0000-000000000001', $$update public.profiles set featured_badge = 'cronista' where id = 'b0000000-0000-0000-0000-000000000001'$$),
  'BD001', 'user_cannot_feature_a_badge_they_do_not_have'
);
select is(
  pg_temp.run_as('authenticated', 'b0000000-0000-0000-0000-000000000001', $$update public.profiles set background = 'brasas' where id = 'b0000000-0000-0000-0000-000000000001'$$),
  'ok', 'user_can_use_an_unlocked_background'
);
select is(
  pg_temp.run_as('authenticated', 'b0000000-0000-0000-0000-000000000001', $$update public.profiles set background = 'bosque' where id = 'b0000000-0000-0000-0000-000000000001'$$),
  'BD002', 'user_cannot_use_a_locked_background'
);
select is(
  pg_temp.run_as('authenticated', 'b0000000-0000-0000-0000-000000000001', $$update public.profiles set background = 'inventado' where id = 'b0000000-0000-0000-0000-000000000001'$$),
  'BD002', 'unknown_background_is_rejected'
);
select is(
  pg_temp.run_as('authenticated', 'b0000000-0000-0000-0000-000000000001', $$update public.profiles set background = 'pergamino', featured_badge = null where id = 'b0000000-0000-0000-0000-000000000001'$$),
  'ok', 'everyone_can_go_back_to_the_default_background_and_no_badge'
);
select is(
  pg_temp.run_as('authenticated', 'b0000000-0000-0000-0000-000000000001', $$update public.profiles set bio = 'Hola' where id = 'b0000000-0000-0000-0000-000000000001'$$),
  'ok', 'editing_other_fields_does_not_trigger_the_cosmetics_check'
);

-- Borrar la cuenta se lleva las insignias.
delete from auth.users where id = 'b0000000-0000-0000-0000-000000000002';
select is((select count(*)::int from public.user_badges where user_id = 'b0000000-0000-0000-0000-000000000002'), 0, 'deleting_the_account_deletes_its_badges');

select * from finish();
rollback;
