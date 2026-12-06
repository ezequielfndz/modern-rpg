-- Fase 8: discusiones y sugerencias (hilos y respuestas).
-- Un hilo es una discusión (con categoría y, opcional, un juego) o una sugerencia (con un estado que
-- cambia solo el administrador). Las reglas las impone la base: límites por día, hilos cerrados, juego publicado.
--   TH001 = límite de hilos, TH002 = límite de respuestas, TH003 = hilo cerrado, oculto o inexistente, TH004 = juego no publicado

create table public.threads (
  id uuid primary key default gen_random_uuid(),
  author_id uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  kind text not null check (kind in ('discusion', 'sugerencia')),
  category text check (category in ('general', 'pregunta', 'guia')),
  game_id uuid references public.games (id) on delete set null,
  title text not null check (char_length(btrim(title)) between 3 and 120),
  body text not null check (char_length(btrim(body)) between 10 and 5000),
  spoiler boolean not null default false,
  status text check (status in ('pendiente', 'en_estudio', 'hecha', 'descartada')),
  closed boolean not null default false,
  hidden boolean not null default false,
  created_at timestamptz not null default now(),
  last_activity_at timestamptz not null default now(),
  -- Una discusión tiene categoría y no estado; una sugerencia tiene estado y no categoría ni juego.
  constraint threads_kind_shape check (
    (kind = 'discusion' and category is not null and status is null)
    or (kind = 'sugerencia' and category is null and status is not null and game_id is null)
  )
);

create table public.thread_replies (
  id uuid primary key default gen_random_uuid(),
  thread_id uuid not null references public.threads (id) on delete cascade,
  author_id uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  body text not null check (char_length(btrim(body)) between 1 and 3000),
  spoiler boolean not null default false,
  hidden boolean not null default false,
  created_at timestamptz not null default now()
);

create index threads_kind_activity_idx on public.threads (kind, last_activity_at desc);
create index threads_game_idx on public.threads (game_id) where game_id is not null;
create index threads_author_created_idx on public.threads (author_id, created_at);
create index thread_replies_thread_created_idx on public.thread_replies (thread_id, created_at);
create index thread_replies_author_created_idx on public.thread_replies (author_id, created_at);

-- Reglas al crear un hilo. Cuenta todo lo publicado (también lo oculto) para que esconder no devuelva el cupo.
create function public.threads_before_insert()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if new.kind = 'sugerencia' then
    new.status := 'pendiente';
  end if;

  if new.game_id is not null
     and not exists (select 1 from public.games g where g.id = new.game_id and g.status = 'published') then
    raise exception 'Ese juego no está publicado' using errcode = 'TH004';
  end if;

  if (select count(*) from public.threads t
      where t.author_id = new.author_id and t.created_at > now() - interval '24 hours') >= 3 then
    raise exception 'Llegaste al límite de hilos por día' using errcode = 'TH001';
  end if;

  return new;
end;
$$;

create trigger threads_before_insert
  before insert on public.threads
  for each row execute function public.threads_before_insert();

-- Reglas al responder: el hilo tiene que existir, estar abierto y visible, y el límite diario.
create function public.thread_replies_before_insert()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not exists (select 1 from public.threads t where t.id = new.thread_id and not t.closed and not t.hidden) then
    raise exception 'El hilo no admite respuestas' using errcode = 'TH003';
  end if;

  if (select count(*) from public.thread_replies r
      where r.author_id = new.author_id and r.created_at > now() - interval '24 hours') >= 20 then
    raise exception 'Llegaste al límite de respuestas por día' using errcode = 'TH002';
  end if;

  return new;
end;
$$;

create trigger thread_replies_before_insert
  before insert on public.thread_replies
  for each row execute function public.thread_replies_before_insert();

-- Una respuesta sube el hilo en la lista.
create function public.thread_replies_after_insert()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  update public.threads set last_activity_at = new.created_at where id = new.thread_id;
  return new;
end;
$$;

create trigger thread_replies_after_insert
  after insert on public.thread_replies
  for each row execute function public.thread_replies_after_insert();

alter table public.threads enable row level security;
alter table public.thread_replies enable row level security;

-- Lectura pública, salvo lo oculto (que ve el administrador). Las respuestas siguen la visibilidad del hilo.
create policy "threads_select_visible" on public.threads for select to anon, authenticated
  using (not hidden or (select public.is_admin()));
create policy "thread_replies_select_visible" on public.thread_replies for select to anon, authenticated
  using ((not hidden or (select public.is_admin()))
         and exists (select 1 from public.threads t where t.id = thread_id));

create policy "threads_insert_own" on public.threads for insert to authenticated
  with check (author_id = (select auth.uid()));
create policy "thread_replies_insert_own" on public.thread_replies for insert to authenticated
  with check (author_id = (select auth.uid()));

-- Solo el administrador cierra, oculta y cambia el estado.
create policy "threads_update_admin" on public.threads for update to authenticated
  using ((select public.is_admin())) with check ((select public.is_admin()));
create policy "thread_replies_update_admin" on public.thread_replies for update to authenticated
  using ((select public.is_admin())) with check ((select public.is_admin()));

-- Cada persona borra lo suyo; el administrador, cualquier cosa.
create policy "threads_delete_own_or_admin" on public.threads for delete to authenticated
  using (author_id = (select auth.uid()) or (select public.is_admin()));
create policy "thread_replies_delete_own_or_admin" on public.thread_replies for delete to authenticated
  using (author_id = (select auth.uid()) or (select public.is_admin()));

revoke all on public.threads from anon, authenticated;
revoke all on public.thread_replies from anon, authenticated;
grant select on public.threads, public.thread_replies to anon, authenticated;
grant insert (kind, category, game_id, title, body, spoiler) on public.threads to authenticated;
grant insert (thread_id, body, spoiler) on public.thread_replies to authenticated;
grant update (closed, hidden, status) on public.threads to authenticated;
grant update (hidden) on public.thread_replies to authenticated;
grant delete on public.threads, public.thread_replies to authenticated;
