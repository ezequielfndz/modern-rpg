-- Bucket público para las portadas de los juegos. Solo el admin sube, cambia o borra.

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'covers',
  'covers',
  true,
  5242880, -- 5 MB
  array['image/jpeg', 'image/png', 'image/webp']
)
on conflict (id) do nothing;

create policy "covers_select_public"
  on storage.objects for select
  to anon, authenticated
  using (bucket_id = 'covers');

create policy "covers_insert_admin"
  on storage.objects for insert
  to authenticated
  with check (bucket_id = 'covers' and (select public.is_admin()));

create policy "covers_update_admin"
  on storage.objects for update
  to authenticated
  using (bucket_id = 'covers' and (select public.is_admin()))
  with check (bucket_id = 'covers' and (select public.is_admin()));

create policy "covers_delete_admin"
  on storage.objects for delete
  to authenticated
  using (bucket_id = 'covers' and (select public.is_admin()));
