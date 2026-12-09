-- Pruebas del alta con email y contraseña: el nombre es opcional y el email nunca se vuelve público.
begin;
select plan(9);

-- Con nombre: el trigger lo toma de "full_name"; los demás datos del formulario no molestan.
insert into auth.users (id, email, raw_user_meta_data) values (
  'c0000000-0000-0000-0000-000000000001', 'ana.gomez@test.local',
  '{"full_name": "Ana Gómez", "terms_accepted_at": "2026-12-09T05:00:00.000Z"}'
);
select is((select display_name from public.profiles where id = 'c0000000-0000-0000-0000-000000000001'), 'Ana Gómez', 'email_signup_display_name_is_the_full_name');
select is((select username from public.profiles where id = 'c0000000-0000-0000-0000-000000000001'), 'ana_gomez', 'email_signup_username_comes_from_the_name');
select is((select avatar_url from public.profiles where id = 'c0000000-0000-0000-0000-000000000001'), null, 'email_signup_has_no_avatar');

-- Sin nombre: usuario genérico, nunca derivado del email.
insert into auth.users (id, email, raw_user_meta_data) values (
  'c0000000-0000-0000-0000-000000000002', 'persona.secreta@test.local',
  '{"terms_accepted_at": "2026-12-09T05:00:00.000Z"}'
);
select matches((select username from public.profiles where id = 'c0000000-0000-0000-0000-000000000002'), '^jugador', 'email_signup_without_name_gets_a_generic_username');
select ok((select username !~ 'persona|secreta|test' from public.profiles where id = 'c0000000-0000-0000-0000-000000000002'), 'email_signup_username_never_contains_the_email');
select is((select display_name from public.profiles where id = 'c0000000-0000-0000-0000-000000000002'), null, 'email_signup_without_name_has_no_display_name');

-- Nombre de un solo carácter o solo espacios: se descarta.
insert into auth.users (id, email, raw_user_meta_data) values (
  'c0000000-0000-0000-0000-000000000003', 'una.letra@test.local', '{"full_name": "A"}'
);
select matches((select username from public.profiles where id = 'c0000000-0000-0000-0000-000000000003'), '^jugador', 'one_character_name_gives_a_generic_username');

insert into auth.users (id, email, raw_user_meta_data) values (
  'c0000000-0000-0000-0000-000000000004', 'espacios@test.local', '{"full_name": "    "}'
);
select is((select display_name from public.profiles where id = 'c0000000-0000-0000-0000-000000000004'), null, 'blank_name_is_discarded');

-- Dos altas sin nombre no chocan entre sí.
insert into auth.users (id, email, raw_user_meta_data) values (
  'c0000000-0000-0000-0000-000000000005', 'otra.persona@test.local', null
);
select ok(
  (select a.username <> b.username
     from public.profiles a, public.profiles b
    where a.id = 'c0000000-0000-0000-0000-000000000005' and b.id = 'c0000000-0000-0000-0000-000000000002'),
  'two_anonymous_signups_get_different_usernames'
);

select * from finish();
rollback;
