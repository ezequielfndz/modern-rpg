-- Alta de perfil para cuentas de Google (y endurecimiento para cualquier proveedor).
--  * El usuario sale del nombre de la cuenta cuando el proveedor no trae "user_name" (Google no lo trae).
--    Se pasa a minúsculas, sin tildes y con guion bajo; si choca o está reservado, generate_username agrega
--    un sufijo. La persona lo puede cambiar después en /perfil.
--  * El avatar también puede venir como "picture" (así lo manda Google).
--  * El avatar solo se acepta si es https y viene de un origen que next/image tiene permitido (GitHub y
--    Google). Cualquier otra dirección queda en null: así un dato raro del proveedor no rompe los perfiles.
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_meta jsonb := coalesce(new.raw_user_meta_data, '{}'::jsonb);
  v_name text;
  v_avatar text;
  v_hint text;
begin
  v_name := nullif(left(btrim(coalesce(
    v_meta ->> 'full_name',
    v_meta ->> 'name',
    v_meta ->> 'user_name'
  )), 40), '');
  if v_name is not null and char_length(v_name) < 2 then
    v_name := null;
  end if;

  v_avatar := coalesce(v_meta ->> 'avatar_url', v_meta ->> 'picture');
  if v_avatar is null
     or not (v_avatar like 'https://avatars.githubusercontent.com/%'
             or v_avatar like 'https://lh3.googleusercontent.com/%') then
    v_avatar := null;
  end if;

  v_hint := coalesce(
    v_meta ->> 'user_name',
    v_meta ->> 'preferred_username',
    translate(lower(v_name), 'áéíóúüñàèìòùâêîôû', 'aeiouunaeiouaeiou')
  );

  insert into public.profiles (id, display_name, avatar_url, username)
  values (new.id, v_name, v_avatar, public.generate_username(v_hint, new.id));
  return new;
end;
$$;
