-- Endurecimiento tras el Security Advisor de Supabase.
-- 1) Las funciones de trigger no tienen por qué ser llamables por la API: Postgres no revisa EXECUTE al
--    disparar un trigger, así que quitarlo no cambia nada de lo que hace la app.
-- 2) award_badges() solo la llama quien tiene sesión.
-- 3) El bucket "covers" sigue siendo público (las imágenes se sirven por URL), pero ya no se puede listar.
-- Quedan a propósito, y documentadas en el ADR 0016: la vista weekly_winners, is_admin() y award_badges() para
-- usuarios con sesión.

revoke execute on function public.handle_new_user() from public, anon, authenticated;
revoke execute on function public.profiles_check_cosmetics() from public, anon, authenticated;
revoke execute on function public.review_votes_check() from public, anon, authenticated;
revoke execute on function public.thread_replies_after_insert() from public, anon, authenticated;
revoke execute on function public.thread_replies_before_insert() from public, anon, authenticated;
revoke execute on function public.threads_before_insert() from public, anon, authenticated;
revoke execute on function public.user_badges_clear_cosmetics() from public, anon, authenticated;

-- rls_auto_enable() la crea la plataforma, no este repo: puede no existir en local.
do $$
begin
  if to_regprocedure('public.rls_auto_enable()') is not null then
    revoke execute on function public.rls_auto_enable() from public, anon, authenticated;
  end if;
end;
$$;

revoke execute on function public.award_badges() from public, anon;
grant execute on function public.award_badges() to authenticated;

-- Quitar la lectura pública de storage.objects evita listar el bucket. Borrar o reemplazar un archivo
-- necesita poder verlo, así que quien sube (admin o dueño de su carpeta) conserva esa lectura.
drop policy "covers_select_public" on storage.objects;

create policy "covers_select_own_or_admin"
  on storage.objects for select
  to authenticated
  using (
    bucket_id = 'covers'
    and (
      (select public.is_admin())
      or name like 'users/' || (select auth.uid())::text || '/%'
    )
  );
