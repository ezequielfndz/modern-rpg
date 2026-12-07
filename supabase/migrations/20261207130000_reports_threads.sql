-- Reportes de hilos y respuestas: se suman a los juegos y reseñas ya reportables.
-- Ni el límite ni la política cambian: cada persona reporta cada contenido una vez, y solo el admin los resuelve.

alter table public.reports drop constraint reports_target_type_check;
alter table public.reports
  add constraint reports_target_type_check check (target_type in ('game', 'review', 'thread', 'reply'));

-- Mismo disparador que antes, con los dos tipos nuevos. Sigue siendo security invoker: respeta las políticas
-- de lectura, así que una persona común no puede reportar (ni averiguar si existe) un hilo o respuesta oculta.
create or replace function public.reports_check_target()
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
  elsif new.target_type = 'thread' then
    if not exists (select 1 from public.threads where id = new.target_id) then
      raise exception 'El hilo reportado no existe.' using errcode = '23503';
    end if;
  elsif new.target_type = 'reply' then
    if not exists (select 1 from public.thread_replies where id = new.target_id) then
      raise exception 'La respuesta reportada no existe.' using errcode = '23503';
    end if;
  end if;
  return new;
end;
$$;
