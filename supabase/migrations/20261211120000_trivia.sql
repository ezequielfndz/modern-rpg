-- Fase 9: trivia de juegos RPG. Diseño: docs/superpowers/specs/2026-12-10-trivia-design.md
-- El servidor manda: nadie lee las respuestas con la API y el tiempo lo mide la base.
--   TR001 = sin sesión, TR002 = límite diario, TR003 = pocas preguntas, TR004 = partida ajena o inexistente,
--   TR005 = partida terminada, TR006 = la pregunta no se pidió o ya se respondió

-- Cuatro opciones distintas, no vacías y de hasta 120 caracteres.
create function public.trivia_options_ok(p_options text[])
returns boolean
language sql
immutable
set search_path = ''
as $$
  select cardinality(p_options) = 4
    and (select count(distinct btrim(o)) from unnest(p_options) o) = 4
    and (select bool_and(char_length(btrim(o)) between 1 and 120) from unnest(p_options) o);
$$;

create table public.trivia_questions (
  id uuid primary key default gen_random_uuid(),
  game_id uuid references public.games (id) on delete set null,
  body text not null check (char_length(btrim(body)) between 5 and 300),
  options text[] not null check (public.trivia_options_ok(options)),
  correct_index smallint not null check (correct_index between 0 and 3),
  explanation text check (explanation is null or char_length(btrim(explanation)) between 1 and 400),
  published boolean not null default false,
  created_at timestamptz not null default now()
);

create index trivia_questions_game_idx on public.trivia_questions (game_id) where published;

-- Una partida. pos es la pregunta en juego (1 a 10; 11 cuando terminó).
create table public.trivia_runs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  game_id uuid references public.games (id) on delete set null,
  started_at timestamptz not null default now(),
  finished_at timestamptz,
  score int not null default 0,
  correct_count int not null default 0,
  streak int not null default 0,
  pos int not null default 1 check (pos between 1 and 11)
);

create index trivia_runs_user_started_idx on public.trivia_runs (user_id, started_at desc);

-- Las 10 preguntas de una partida, ya sorteadas y con las opciones en el orden en que se muestran.
-- Es una copia: borrar o editar la pregunta original no rompe una partida en curso.
create table public.trivia_run_questions (
  run_id uuid not null references public.trivia_runs (id) on delete cascade,
  pos int not null check (pos between 1 and 10),
  question_id uuid references public.trivia_questions (id) on delete set null,
  body text not null,
  options text[] not null,
  correct_pos smallint not null check (correct_pos between 0 and 3),
  explanation text,
  served_at timestamptz,
  answered_at timestamptz,
  chosen smallint check (chosen between 0 and 3),
  correct boolean,
  elapsed_ms int,
  points int,
  bonus int,
  streak_bonus int,
  primary key (run_id, pos)
);

-- Una fila por partida terminada: de acá salen los rankings.
create table public.trivia_results (
  run_id uuid primary key references public.trivia_runs (id) on delete cascade,
  user_id uuid not null references public.profiles (id) on delete cascade,
  week date not null,
  score int not null,
  correct_count int not null,
  finished_at timestamptz not null
);

create index trivia_results_week_idx on public.trivia_results (week, score desc);
create index trivia_results_user_idx on public.trivia_results (user_id);

alter table public.trivia_questions enable row level security;
alter table public.trivia_runs enable row level security;
alter table public.trivia_run_questions enable row level security;
alter table public.trivia_results enable row level security;

revoke all on public.trivia_questions, public.trivia_runs, public.trivia_run_questions, public.trivia_results from anon, authenticated;
grant select, insert, update, delete on public.trivia_questions to authenticated;
grant select on public.trivia_runs, public.trivia_run_questions to authenticated;
grant select on public.trivia_results to anon, authenticated;

-- Preguntas: solo el administrador (llevan la respuesta). Las partidas leen una copia a través de las funciones.
create policy "trivia_questions_admin" on public.trivia_questions for all to authenticated
  using ((select public.is_admin())) with check ((select public.is_admin()));

-- Cada persona ve sus partidas. Las preguntas de una partida solo cuando ya terminó (antes llevan la respuesta).
create policy "trivia_runs_select_own" on public.trivia_runs for select to authenticated
  using (user_id = (select auth.uid()));
create policy "trivia_run_questions_select_finished_own" on public.trivia_run_questions for select to authenticated
  using (exists (
    select 1 from public.trivia_runs r
    where r.id = run_id and r.user_id = (select auth.uid()) and r.finished_at is not null
  ));

-- Resultados: públicos y de solo lectura (solo puntajes, sin datos privados).
create policy "trivia_results_select_public" on public.trivia_results for select to anon, authenticated
  using (true);

-- ---------------------------------------------------------------------------
-- Funciones del juego
-- ---------------------------------------------------------------------------

-- Empieza una partida de 10 preguntas al azar (de un juego, si se pide). Si hay una en curso de la última hora, la retoma.
-- Cada persona puede empezar 3 por día argentino, y una abandonada cuenta.
create function public.trivia_start(p_game uuid default null)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
#variable_conflict use_column
declare
  v_uid uuid := auth.uid();
  v_run uuid;
  v_n int := 0;
  q record;
  v_perm int[];
  v_correct int;
begin
  if v_uid is null then
    raise exception 'Hace falta iniciar sesión.' using errcode = 'TR001';
  end if;

  select id into v_run from public.trivia_runs
  where user_id = v_uid and finished_at is null and started_at > now() - interval '1 hour'
  order by started_at desc limit 1;
  if v_run is not null then
    return v_run;
  end if;

  if (
    select count(*) from public.trivia_runs
    where user_id = v_uid
      and (started_at at time zone 'America/Argentina/Buenos_Aires')::date = (now() at time zone 'America/Argentina/Buenos_Aires')::date
  ) >= 3 then
    raise exception 'Ya jugaste las 3 partidas de hoy.' using errcode = 'TR002';
  end if;

  if (
    select count(*) from public.trivia_questions where published and (p_game is null or game_id = p_game)
  ) < 10 then
    raise exception 'No hay suficientes preguntas.' using errcode = 'TR003';
  end if;

  insert into public.trivia_runs (user_id, game_id) values (v_uid, p_game) returning id into v_run;

  for q in
    select id, body, options, correct_index, explanation
    from public.trivia_questions
    where published and (p_game is null or game_id = p_game)
    order by random() limit 10
  loop
    v_n := v_n + 1;
    -- Orden de las opciones sorteado: v_perm[k] es la opción original que se muestra en el lugar k.
    select array_agg(i order by random()) into v_perm from generate_series(1, 4) i;
    select k - 1 into v_correct from generate_series(1, 4) k where v_perm[k] = q.correct_index + 1;
    insert into public.trivia_run_questions (run_id, pos, question_id, body, options, correct_pos, explanation)
    values (
      v_run, v_n, q.id, q.body,
      array(select q.options[v_perm[k]] from generate_series(1, 4) k order by k),
      v_correct, q.explanation
    );
  end loop;

  return v_run;
end;
$$;

-- Cierra la pregunta en juego de una partida (con la opción elegida, o sin ella si se venció) y suma los puntos.
-- Uso interno de las funciones de abajo: nadie la llama por la API.
create function public.trivia_settle(p_run uuid, p_chosen int)
returns table (
  correct boolean, correct_option int, points int, bonus int, streak_bonus int,
  explanation text, elapsed_ms int, timed_out boolean, finished boolean, score int
)
language plpgsql
security definer
set search_path = ''
as $$
#variable_conflict use_column
declare
  v_run public.trivia_runs%rowtype;
  v_rq public.trivia_run_questions%rowtype;
  v_ms int;
  v_late boolean;
  v_correct boolean;
  v_bonus int := 0;
  v_streak_bonus int := 0;
  v_points int := 0;
  v_finished boolean;
begin
  select * into v_run from public.trivia_runs where id = p_run for update;
  select * into v_rq from public.trivia_run_questions where run_id = p_run and pos = v_run.pos for update;

  v_ms := least(floor(extract(epoch from (now() - v_rq.served_at)) * 1000), 2147483647)::int;
  -- 10 segundos para responder, más 1 de tolerancia por la demora de la red.
  v_late := v_ms > 11000;
  v_correct := p_chosen is not null and not v_late and p_chosen = v_rq.correct_pos;

  if v_correct then
    -- Velocidad: +5 si responde en menos de 1 s, un punto menos por segundo, nada desde los 5 s.
    v_bonus := greatest(0, 5 - floor(v_ms / 1000.0)::int);
    -- Racha: +1 desde la segunda correcta seguida.
    v_streak_bonus := case when v_run.streak >= 1 then 1 else 0 end;
    v_points := 3 + v_bonus + v_streak_bonus;
  end if;

  update public.trivia_run_questions set
    answered_at = now(), chosen = p_chosen, correct = v_correct, elapsed_ms = v_ms,
    points = v_points, bonus = v_bonus, streak_bonus = v_streak_bonus
  where run_id = p_run and pos = v_run.pos;

  v_finished := v_run.pos >= 10;
  update public.trivia_runs set
    score = public.trivia_runs.score + v_points,
    correct_count = public.trivia_runs.correct_count + case when v_correct then 1 else 0 end,
    streak = case when v_correct then v_run.streak + 1 else 0 end,
    pos = v_run.pos + 1,
    finished_at = case when v_finished then now() else null end
  where id = p_run
  returning public.trivia_runs.score into v_run.score;

  if v_finished then
    insert into public.trivia_results (run_id, user_id, week, score, correct_count, finished_at)
    select r.id, r.user_id, public.week_start(now()), r.score, r.correct_count, r.finished_at
    from public.trivia_runs r where r.id = p_run;
  end if;

  return query select
    v_correct, v_rq.correct_pos::int, v_points, v_bonus, v_streak_bonus,
    v_rq.explanation, v_ms, (p_chosen is null or v_late), v_finished, v_run.score;
end;
$$;

-- Devuelve la pregunta en juego (sin la respuesta) y los segundos que le quedan. La primera vez fija la hora en que
-- salió; recargar la página no reinicia el reloj. Si la anterior se venció sin respuesta, la cierra con 0 puntos.
-- Si la partida ya terminó (o termina al cerrar la vencida), no devuelve filas.
create function public.trivia_question(p_run uuid)
returns table (pos int, total int, body text, options text[], seconds_left numeric)
language plpgsql
security definer
set search_path = ''
as $$
#variable_conflict use_column
declare
  v_run public.trivia_runs%rowtype;
  v_rq public.trivia_run_questions%rowtype;
begin
  select * into v_run from public.trivia_runs where id = p_run and user_id = auth.uid() for update;
  if not found then
    raise exception 'Partida no encontrada.' using errcode = 'TR004';
  end if;

  loop
    if v_run.finished_at is not null then
      return;
    end if;
    select * into v_rq from public.trivia_run_questions where run_id = p_run and pos = v_run.pos;
    if v_rq.served_at is not null and v_rq.answered_at is null and now() > v_rq.served_at + interval '11 seconds' then
      perform public.trivia_settle(p_run, null);
      select * into v_run from public.trivia_runs where id = p_run;
      continue;
    end if;
    exit;
  end loop;

  if v_rq.served_at is null then
    update public.trivia_run_questions set served_at = now() where run_id = p_run and pos = v_run.pos;
    v_rq.served_at := now();
  end if;

  return query select
    v_rq.pos, 10, v_rq.body, v_rq.options,
    greatest(0, 10 - extract(epoch from (now() - v_rq.served_at)))::numeric;
end;
$$;

-- Responde la pregunta en juego con la opción elegida (0 a 3, tal como se mostraron) y devuelve el resultado.
create function public.trivia_answer(p_run uuid, p_chosen int)
returns table (
  correct boolean, correct_option int, points int, bonus int, streak_bonus int,
  explanation text, elapsed_ms int, timed_out boolean, finished boolean, score int
)
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_run public.trivia_runs%rowtype;
  v_rq public.trivia_run_questions%rowtype;
begin
  select * into v_run from public.trivia_runs where id = p_run and user_id = auth.uid() for update;
  if not found then
    raise exception 'Partida no encontrada.' using errcode = 'TR004';
  end if;
  if p_chosen is null or p_chosen not between 0 and 3 then
    raise exception 'La opción tiene que ser de 0 a 3.' using errcode = '22023';
  end if;
  if v_run.finished_at is not null then
    raise exception 'La partida ya terminó.' using errcode = 'TR005';
  end if;
  select * into v_rq from public.trivia_run_questions where run_id = p_run and pos = v_run.pos;
  if v_rq.served_at is null or v_rq.answered_at is not null then
    raise exception 'Primero hay que pedir la pregunta.' using errcode = 'TR006';
  end if;

  return query select * from public.trivia_settle(p_run, p_chosen);
end;
$$;

revoke execute on function public.trivia_settle(uuid, int) from public, anon, authenticated;
revoke execute on function public.trivia_start(uuid) from public, anon;
revoke execute on function public.trivia_question(uuid) from public, anon;
revoke execute on function public.trivia_answer(uuid, int) from public, anon;
grant execute on function public.trivia_start(uuid) to authenticated;
grant execute on function public.trivia_question(uuid) to authenticated;
grant execute on function public.trivia_answer(uuid, int) to authenticated;

-- ---------------------------------------------------------------------------
-- Rankings (públicos; corren con los permisos de quien consulta y solo leen datos públicos)
-- ---------------------------------------------------------------------------

-- Semanal: la mejor partida de cada persona en la semana (lunes argentino). Desempata quien la terminó antes.
create function public.trivia_ranking_weekly(p_week date default public.week_start(now()))
returns table (place bigint, user_id uuid, username text, display_name text, avatar_url text, score int, correct_count int)
language sql
stable
set search_path = ''
as $$
  select row_number() over (order by b.score desc, b.finished_at asc), b.user_id, p.username, p.display_name, p.avatar_url,
         b.score, b.correct_count
  from (
    select distinct on (r.user_id) r.user_id, r.score, r.correct_count, r.finished_at
    from public.trivia_results r
    where r.week = p_week
    order by r.user_id, r.score desc, r.finished_at asc
  ) b
  join public.profiles p on p.id = b.user_id
  order by 1
  limit 20;
$$;

-- Histórico: suma de todas las partidas terminadas. Desempata quien llegó antes a ese total.
create function public.trivia_ranking_total()
returns table (place bigint, user_id uuid, username text, display_name text, avatar_url text, score int, games int)
language sql
stable
set search_path = ''
as $$
  select row_number() over (order by t.score desc, t.last_at asc), t.user_id, p.username, p.display_name, p.avatar_url,
         t.score, t.games
  from (
    select r.user_id, sum(r.score)::int as score, count(*)::int as games, max(r.finished_at) as last_at
    from public.trivia_results r
    group by r.user_id
  ) t
  join public.profiles p on p.id = t.user_id
  order by 1
  limit 20;
$$;

revoke execute on function public.trivia_ranking_weekly(date) from public;
revoke execute on function public.trivia_ranking_total() from public;
grant execute on function public.trivia_ranking_weekly(date) to anon, authenticated;
grant execute on function public.trivia_ranking_total() to anon, authenticated;
