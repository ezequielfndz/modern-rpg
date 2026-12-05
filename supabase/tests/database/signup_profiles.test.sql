-- Pruebas del alta automática de perfiles (GitHub, Google y datos raros).
begin;
select plan(13);

-- Google: nombre con tilde, avatar como "avatar_url".
insert into auth.users (id, email, raw_user_meta_data) values (
  'b0000000-0000-0000-0000-000000000001', 'juan@test.local',
  '{"full_name": "Juan Pérez", "name": "Juan Pérez", "avatar_url": "https://lh3.googleusercontent.com/a/abc=s96-c"}'
);
select is((select username from public.profiles where id = 'b0000000-0000-0000-0000-000000000001'), 'juan_perez', 'google_username_comes_from_the_name_without_accents');
select is((select display_name from public.profiles where id = 'b0000000-0000-0000-0000-000000000001'), 'Juan Pérez', 'google_display_name_is_the_full_name');
select is((select avatar_url from public.profiles where id = 'b0000000-0000-0000-0000-000000000001'), 'https://lh3.googleusercontent.com/a/abc=s96-c', 'google_avatar_is_saved');

-- Mismo nombre otra vez: el usuario no se repite.
insert into auth.users (id, email, raw_user_meta_data) values (
  'b0000000-0000-0000-0000-000000000002', 'juan2@test.local', '{"full_name": "Juan Pérez"}'
);
select matches((select username from public.profiles where id = 'b0000000-0000-0000-0000-000000000002'), '^juan_perez_[0-9a-f]{4}$', 'same_name_gets_a_suffix');

-- Google que manda el avatar como "picture".
insert into auth.users (id, email, raw_user_meta_data) values (
  'b0000000-0000-0000-0000-000000000003', 'ana@test.local',
  '{"name": "Ana", "picture": "https://lh3.googleusercontent.com/a/xyz=s96-c"}'
);
select is((select avatar_url from public.profiles where id = 'b0000000-0000-0000-0000-000000000003'), 'https://lh3.googleusercontent.com/a/xyz=s96-c', 'picture_is_used_when_there_is_no_avatar_url');

-- GitHub: el usuario de GitHub tiene prioridad sobre el nombre.
insert into auth.users (id, email, raw_user_meta_data) values (
  'b0000000-0000-0000-0000-000000000004', 'octo@test.local',
  '{"user_name": "OctoCat", "name": "Octo Cat", "avatar_url": "https://avatars.githubusercontent.com/u/1?v=4"}'
);
select is((select username from public.profiles where id = 'b0000000-0000-0000-0000-000000000004'), 'octocat', 'github_username_has_priority_over_the_name');
select is((select avatar_url from public.profiles where id = 'b0000000-0000-0000-0000-000000000004'), 'https://avatars.githubusercontent.com/u/1?v=4', 'github_avatar_is_saved');

-- Sin datos útiles.
insert into auth.users (id, email, raw_user_meta_data) values ('b0000000-0000-0000-0000-000000000005', 'vacio@test.local', null);
select matches((select username from public.profiles where id = 'b0000000-0000-0000-0000-000000000005'), '^jugador', 'no_metadata_gives_a_generic_username');

insert into auth.users (id, email, raw_user_meta_data) values ('b0000000-0000-0000-0000-000000000006', 'raro@test.local', '{"full_name": "!!"}');
select matches((select username from public.profiles where id = 'b0000000-0000-0000-0000-000000000006'), '^jugador', 'a_name_without_letters_gives_a_generic_username');

-- Avatares de orígenes no permitidos.
insert into auth.users (id, email, raw_user_meta_data) values (
  'b0000000-0000-0000-0000-000000000007', 'otro@test.local', '{"name": "Otro", "avatar_url": "https://example.com/yo.png"}'
);
select is((select avatar_url from public.profiles where id = 'b0000000-0000-0000-0000-000000000007'), null, 'avatar_from_an_unknown_host_is_discarded');

insert into auth.users (id, email, raw_user_meta_data) values (
  'b0000000-0000-0000-0000-000000000008', 'http@test.local', '{"name": "Http", "avatar_url": "http://lh3.googleusercontent.com/a/abc"}'
);
select is((select avatar_url from public.profiles where id = 'b0000000-0000-0000-0000-000000000008'), null, 'avatar_without_https_is_discarded');

-- Nombre reservado.
insert into auth.users (id, email, raw_user_meta_data) values ('b0000000-0000-0000-0000-000000000009', 'adm@test.local', '{"full_name": "Admin"}');
select matches((select username from public.profiles where id = 'b0000000-0000-0000-0000-000000000009'), '^admin_', 'reserved_name_gets_a_suffix');

-- Nombre larguísimo: se recorta y el usuario respeta el formato.
insert into auth.users (id, email, raw_user_meta_data) values (
  'b0000000-0000-0000-0000-000000000010', 'largo@test.local',
  jsonb_build_object('full_name', repeat('Muy Largo ', 8))
);
select ok(
  (select char_length(display_name) <= 40 and username ~ '^[a-z0-9_]{3,20}$' from public.profiles where id = 'b0000000-0000-0000-0000-000000000010'),
  'long_name_is_trimmed_and_username_keeps_its_format'
);

select * from finish();
rollback;
