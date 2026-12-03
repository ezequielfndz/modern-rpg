-- Reportes de contenido: cualquier persona con sesión puede reportar un juego o una reseña.
-- Cada persona reporta cada contenido una sola vez; solo un admin ve todos y los resuelve.

create table public.reports (
  id uuid primary key default gen_random_uuid(),
  reporter_id uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  target_type text not null check (target_type in ('game', 'review')),
  target_id uuid not null,
  reason text not null check (reason in ('ilegal', 'sexual', 'spam', 'derechos', 'otro')),
  details text check (details is null or char_length(details) between 1 and 500),
  status text not null default 'open' check (status in ('open', 'resolved', 'dismissed')),
  created_at timestamptz not null default now(),
  resolved_by uuid references public.profiles (id) on delete set null,
  resolved_at timestamptz,
  constraint reports_one_per_person_and_target unique (reporter_id, target_type, target_id),
  -- Un reporte abierto no tiene fecha de resolución y uno resuelto o descartado sí.
  constraint reports_resolution_matches check ((status = 'open') = (resolved_at is null))
);

create index reports_status_created_idx on public.reports (status, created_at);

-- target_id apunta a una de dos tablas, así que no puede ser una clave foránea común.
-- Este disparador (que corre antes de las reglas de la tabla, por eso ignora los tipos desconocidos) comprueba que el contenido exista y que quien reporta pueda verlo
-- (security invoker: respeta las políticas de juegos y reseñas, así no se puede
-- averiguar si existe una propuesta pendiente ajena).
create function public.reports_check_target()
returns trigger
language plpgsql
security invoker
set search_path = ''
as $$
begin
  if new.target_type = 'game' then
    if not exists (select 1 from public.games where id = new.target_id) then
      raise exception 'El juego reportado no existe.' using errcode = '23503';
    end if;
  elsif new.target_type = 'review' then
    if not exists (select 1 from public.reviews where id = new.target_id) then
      raise exception 'La reseña reportada no existe.' using errcode = '23503';
    end if;
  end if;
  return new;
end;
$$;

create trigger reports_check_target
  before insert on public.reports
  for each row execute function public.reports_check_target();

alter table public.reports enable row level security;

-- Cada persona ve sus reportes; el admin ve todos.
create policy "reports_select_own_or_admin"
  on public.reports for select
  to authenticated
  using (reporter_id = (select auth.uid()) or (select public.is_admin()));

-- Solo con sesión, a nombre propio y siempre como reporte abierto.
create policy "reports_insert_own"
  on public.reports for insert
  to authenticated
  with check (reporter_id = (select auth.uid()) and status = 'open');

-- Solo el admin los resuelve o descarta.
create policy "reports_update_admin"
  on public.reports for update
  to authenticated
  using ((select public.is_admin()))
  with check ((select public.is_admin()));

-- Sin política de borrado: los reportes no se borran (solo desaparecen si se borra la cuenta de quien reportó).

-- Permisos de columnas: al crear solo se eligen estos campos y al resolver solo estos otros.
revoke all on public.reports from anon, authenticated;
grant select on public.reports to authenticated;
grant insert (reporter_id, target_type, target_id, reason, details) on public.reports to authenticated;
grant update (status, resolved_by, resolved_at) on public.reports to authenticated;
