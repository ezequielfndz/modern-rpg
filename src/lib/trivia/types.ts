// La pregunta en juego. Nunca incluye la respuesta correcta.
export type TriviaQuestion = {
  pos: number;
  total: number;
  body: string;
  options: string[];
  secondsLeft: number;
};

export type QuestionState =
  | { status: "question"; question: TriviaQuestion }
  | { status: "finished" }
  | { status: "missing" };

export type StartResult = { ok: true; runId: string } | { ok: false; error: string };

// Lo que devuelve la base al responder. correctOption es el lugar (0 a 3) de la opción correcta tal como se mostró.
export type AnswerResult = {
  correct: boolean;
  correctOption: number;
  points: number;
  bonus: number;
  streakBonus: number;
  explanation: string | null;
  elapsedMs: number;
  timedOut: boolean;
  finished: boolean;
  score: number;
};

export type AnswerOutcome = ({ ok: true } & AnswerResult) | { ok: false; error: string; finished?: boolean };

// Una pregunta de una partida terminada, con lo que se eligió y los puntos que dio.
export type RunAnswer = {
  pos: number;
  body: string;
  options: string[];
  correctPos: number;
  chosen: number | null;
  correct: boolean;
  points: number;
  bonus: number;
  streakBonus: number;
  elapsedMs: number;
  explanation: string | null;
};

export type RunSummary = {
  id: string;
  score: number;
  correctCount: number;
  startedAt: string;
  finishedAt: string | null;
  // Vacío mientras la partida sigue en curso (las respuestas no se pueden ver antes).
  answers: RunAnswer[];
};

type RankingPerson = {
  place: number;
  userId: string;
  username: string | null;
  displayName: string | null;
  avatarUrl: string | null;
  score: number;
};

export type WeeklyRankingRow = RankingPerson & { correctCount: number };
export type TotalRankingRow = RankingPerson & { games: number };

// Qué se puede jugar hoy: la mezcla (si hay al menos 10 preguntas) y los juegos con 10 o más.
export type Availability = {
  mix: boolean;
  mixQuestions: number;
  games: { id: string; slug: string; title: string; questions: number }[];
};
