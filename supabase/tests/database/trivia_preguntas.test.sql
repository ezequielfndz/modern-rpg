begin;
select plan(4);

select ok(
  (select count(*) from public.trivia_questions where published) >= 100,
  'hay al menos 100 preguntas publicadas'
);

select ok(
  (select count(*) from public.trivia_questions where published and game_id is null) >= 10,
  'hay al menos 10 preguntas generales (alcanza para la Mezcla)'
);

select ok(
  not exists (
    select 1 from public.trivia_questions
    where body = '¿Qué estudio creó The Witcher 3: Wild Hunt?'
  ),
  'las preguntas de prueba viejas ya no están'
);

select ok(
  (select count(distinct body) from public.trivia_questions) = (select count(*) from public.trivia_questions),
  'no hay preguntas repetidas'
);

select * from finish();
rollback;
