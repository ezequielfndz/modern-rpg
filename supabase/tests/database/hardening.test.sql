-- Pruebas del endurecimiento (Security Advisor): quién puede ejecutar qué. Se corren con: npx supabase test db
begin;
select plan(14);

-- Funciones que solo usan los triggers: nadie las llama a mano por la API.
select ok(not has_function_privilege('anon', 'public.handle_new_user()', 'execute')
  and not has_function_privilege('authenticated', 'public.handle_new_user()', 'execute'), 'trigger_fn_handle_new_user_is_not_callable');
select ok(not has_function_privilege('anon', 'public.profiles_check_cosmetics()', 'execute')
  and not has_function_privilege('authenticated', 'public.profiles_check_cosmetics()', 'execute'), 'trigger_fn_profiles_check_cosmetics_is_not_callable');
select ok(not has_function_privilege('anon', 'public.review_votes_check()', 'execute')
  and not has_function_privilege('authenticated', 'public.review_votes_check()', 'execute'), 'trigger_fn_review_votes_check_is_not_callable');
select ok(not has_function_privilege('anon', 'public.thread_replies_after_insert()', 'execute')
  and not has_function_privilege('authenticated', 'public.thread_replies_after_insert()', 'execute'), 'trigger_fn_thread_replies_after_insert_is_not_callable');
select ok(not has_function_privilege('anon', 'public.thread_replies_before_insert()', 'execute')
  and not has_function_privilege('authenticated', 'public.thread_replies_before_insert()', 'execute'), 'trigger_fn_thread_replies_before_insert_is_not_callable');
select ok(not has_function_privilege('anon', 'public.threads_before_insert()', 'execute')
  and not has_function_privilege('authenticated', 'public.threads_before_insert()', 'execute'), 'trigger_fn_threads_before_insert_is_not_callable');
select ok(not has_function_privilege('anon', 'public.user_badges_clear_cosmetics()', 'execute')
  and not has_function_privilege('authenticated', 'public.user_badges_clear_cosmetics()', 'execute'), 'trigger_fn_user_badges_clear_cosmetics_is_not_callable');

-- Los triggers siguen funcionando aunque nadie pueda llamar a sus funciones.
insert into auth.users (id, email, raw_user_meta_data)
values ('d0000000-0000-0000-0000-000000000001', 'endurecer@test.local', '{"full_name": "Prueba Endurecer"}');
select ok(exists (select 1 from public.profiles where id = 'd0000000-0000-0000-0000-000000000001'), 'signup_trigger_still_creates_the_profile');

-- Las insignias solo las reparte quien tiene sesión.
select ok(not has_function_privilege('anon', 'public.award_badges()', 'execute'), 'award_badges_is_not_callable_by_visitors');
select ok(has_function_privilege('authenticated', 'public.award_badges()', 'execute'), 'award_badges_is_callable_by_signed_in_users');

-- is_admin() la usan las políticas de lectura, también la de visitantes: tiene que seguir abierta.
select ok(has_function_privilege('anon', 'public.is_admin()', 'execute')
  and has_function_privilege('authenticated', 'public.is_admin()', 'execute'), 'is_admin_stays_callable_for_policies');

-- La vista de ganadores semanales sigue siendo pública a propósito.
select ok(has_table_privilege('anon', 'public.weekly_winners', 'select'), 'weekly_winners_stays_public');

-- Portadas: el bucket sigue siendo público, pero ya no se puede listar.
select ok(not exists (select 1 from pg_policies where schemaname = 'storage' and tablename = 'objects'
  and policyname = 'covers_select_public'), 'covers_public_listing_policy_is_gone');
select ok(exists (select 1 from pg_policies where schemaname = 'storage' and tablename = 'objects'
  and policyname = 'covers_select_own_or_admin' and roles = '{authenticated}'), 'covers_select_is_for_signed_in_users_only');

select * from finish();
rollback;
