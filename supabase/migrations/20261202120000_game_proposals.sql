-- Fase 5 (aportes de la comunidad): propuestas de juegos con aprobación y portadas de usuarios.

-- ---------------------------------------------------------------------------
-- Juegos: estado, quién propuso y quién revisó
-- ---------------------------------------------------------------------------
-- La puntuación y la reseña son la opinión del editor. Un juego propuesto por la
-- comunidad todavía no las tiene, así que dejan de ser obligatorias salvo en los
-- juegos del editor (ver la restricción games_editor_fields_required). Una propuesta
-- puede dejar la reseña en null o vacía.
alter table public.games
  alter column rating drop not null,
  alter column review_body drop not null,
  add column from_community boolean not null default false,
  add column status text not null default 'published'
    check (status in ('pending', 'published', 'rejected')),
  add column proposed_by uuid references public.profiles (id) on delete set null,
  add column proposed_at timestamptz,
  add column reviewed_by uuid references public.profiles (id) on delete set null,
  add column reviewed_at timestamptz,
  add column rejection_reason text
    check (rejection_reason is null or char_length(rejection_reason) between 5 and 500);

alter table public.games
  -- Los juegos del editor siguen exigiendo puntuación y reseña.
  add constraint games_editor_fields_required
    check (from_community or (rating is not null and review_body is not null)),
  -- Solo los aportes de la comunidad pueden estar pendientes o rechazados.
  add constraint games_status_needs_community
    check (status = 'published' or from_community),
  -- Un rechazo lleva siempre su motivo, y el motivo solo existe en los rechazos.
  add constraint games_rejection_reason_matches
    check ((status = 'rejected') = (rejection_reason is not null));

-- Los juegos que ya existen son del editor y están publicados (valores por defecto).

-- ---------------------------------------------------------------------------
-- Lectura: el público solo ve lo publicado; la autora ve lo suyo; el admin ve todo
-- ---------------------------------------------------------------------------
drop policy "games_select_public" on public.games;

create policy "games_select_visible"
  on public.games for select
  to anon, authenticated
  using (
    status = 'published'
    or proposed_by = (select auth.uid())
    or (select public.is_admin())
  );

-- ---------------------------------------------------------------------------
-- Escritura de propuestas por parte de la comunidad
-- ---------------------------------------------------------------------------
-- Una propuesta siempre nace y vuelve a quedar "pending", a nombre de quien la escribe,
-- sin puntuación ni reseña del editor, sin datos de revisión y con la portada (si hay)
-- en la carpeta propia. Así nadie puede publicarse solo ni usar la portada de otra persona.
create policy "games_insert_proposal"
  on public.games for insert
  to authenticated
  with check (
    from_community
    and status = 'pending'
    and proposed_by = (select auth.uid())
    and rating is null
    and coalesce(review_body, '') = ''
    and not is_placeholder
    and reviewed_by is null
    and reviewed_at is null
    and rejection_reason is null
    and (cover_path is null or cover_path like 'users/' || (select auth.uid())::text || '/%')
  );

-- Se puede editar la propuesta propia mientras esté pendiente o rechazada; al editarla
-- queda de nuevo pendiente y sin motivo de rechazo.
create policy "games_update_own_proposal"
  on public.games for update
  to authenticated
  using (
    from_community
    and proposed_by = (select auth.uid())
    and status in ('pending', 'rejected')
  )
  with check (
    from_community
    and status = 'pending'
    and proposed_by = (select auth.uid())
    and rating is null
    and coalesce(review_body, '') = ''
    and not is_placeholder
    and reviewed_by is null
    and reviewed_at is null
    and rejection_reason is null
    and (cover_path is null or cover_path like 'users/' || (select auth.uid())::text || '/%')
  );

-- Y se puede retirar mientras no esté publicada.
create policy "games_delete_own_proposal"
  on public.games for delete
  to authenticated
  using (
    from_community
    and proposed_by = (select auth.uid())
    and status in ('pending', 'rejected')
  );

-- ---------------------------------------------------------------------------
-- Reseñas y favoritos: solo sobre juegos publicados
-- ---------------------------------------------------------------------------
drop policy "reviews_insert_own" on public.reviews;

create policy "reviews_insert_own"
  on public.reviews for insert
  to authenticated
  with check (
    user_id = (select auth.uid())
    and exists (select 1 from public.games g where g.id = game_id and g.status = 'published')
  );

drop policy "favorite_games_insert_own" on public.favorite_games;
drop policy "favorite_games_update_own" on public.favorite_games;

create policy "favorite_games_insert_own"
  on public.favorite_games for insert
  to authenticated
  with check (
    user_id = (select auth.uid())
    and exists (select 1 from public.games g where g.id = game_id and g.status = 'published')
  );

create policy "favorite_games_update_own"
  on public.favorite_games for update
  to authenticated
  using (user_id = (select auth.uid()))
  with check (
    user_id = (select auth.uid())
    and exists (select 1 from public.games g where g.id = game_id and g.status = 'published')
  );

-- ---------------------------------------------------------------------------
-- Portadas de usuarios: carpeta propia dentro del bucket "covers"
-- ---------------------------------------------------------------------------
-- El tipo (JPG, PNG o WebP) y el tamaño (5 MB) los limita el propio bucket.
create policy "covers_insert_own_folder"
  on storage.objects for insert
  to authenticated
  with check (
    bucket_id = 'covers'
    and name like 'users/' || (select auth.uid())::text || '/%'
  );

create policy "covers_update_own_folder"
  on storage.objects for update
  to authenticated
  using (bucket_id = 'covers' and name like 'users/' || (select auth.uid())::text || '/%')
  with check (bucket_id = 'covers' and name like 'users/' || (select auth.uid())::text || '/%');

create policy "covers_delete_own_folder"
  on storage.objects for delete
  to authenticated
  using (bucket_id = 'covers' and name like 'users/' || (select auth.uid())::text || '/%');
