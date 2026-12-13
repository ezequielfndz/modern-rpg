import {
  BONUS_MARK_PERCENT,
  liveBonus,
  optionLabel,
  optionStatus,
  pointsBreakdown,
  resultTitle,
  timerPercent,
  type PlayState,
} from "@/lib/trivia/play";
import type { TriviaQuestion } from "@/lib/trivia/types";

type Props = {
  question: TriviaQuestion;
  state: PlayState;
  secondsLeft: number;
  onChoose: (option: number) => void;
  onNext: () => void;
  nextPending?: boolean;
  nextRef?: React.Ref<HTMLButtonElement>;
  headingRef?: React.Ref<HTMLHeadingElement>;
};

const OPTION =
  "flex w-full cursor-pointer items-center gap-3 rounded-lg border border-border px-4 py-3 text-left transition-colors hover:bg-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring disabled:cursor-not-allowed";
const STATUS_CLASS = {
  neutral: "",
  chosen: "border-primary bg-muted",
  correct: "border-emerald-600 bg-emerald-600/10",
  wrong: "border-destructive bg-destructive/10",
} as const;
const STATUS_TEXT = { neutral: "", chosen: "Elegida", correct: "Correcta", wrong: "Tu respuesta" } as const;

// La pregunta, sus opciones y el aviso de lo que pasó. No tiene estado propio: lo maneja trivia-player.
export function QuestionCard({ question, state, secondsLeft, onChoose, onNext, nextPending = false, nextRef, headingRef }: Props) {
  const asking = state.phase === "asking";
  const bonusNow = liveBonus(secondsLeft);

  return (
    <section aria-labelledby="pregunta" className="mx-auto w-full max-w-2xl">
      <p className="text-sm text-muted-foreground">
        Pregunta {question.pos} de {question.total}
      </p>

      <div className="mt-3">
        <div className="relative h-3 overflow-hidden rounded-full bg-muted" aria-hidden="true">
          <div className="h-full bg-primary" style={{ width: `${timerPercent(secondsLeft)}%` }} />
          <div className="absolute inset-y-0 w-0.5 bg-foreground/60" style={{ left: `${BONUS_MARK_PERCENT}%` }} />
        </div>
        <p className="mt-2 flex flex-wrap justify-between gap-2 text-sm text-muted-foreground">
          <span>Tiempo: {Math.ceil(secondsLeft)} s</span>
          <span>{asking && bonusNow > 0 ? `Bonus de velocidad ahora: +${bonusNow}` : "Sin bonus de velocidad"}</span>
        </p>
      </div>

      <h1
        id="pregunta"
        ref={headingRef}
        tabIndex={-1}
        className="mt-6 font-display text-2xl font-bold leading-snug focus:outline-none sm:text-3xl"
      >
        {question.body}
      </h1>
      {asking && <p className="sr-only">Tenés {Math.ceil(question.secondsLeft)} segundos para responder.</p>}

      <ul className="mt-6 grid gap-3">
        {question.options.map((option, index) => {
          const status = optionStatus(index, state);
          return (
            <li key={index}>
              <button
                type="button"
                disabled={!asking}
                onClick={() => onChoose(index)}
                aria-keyshortcuts={String(index + 1)}
                className={`${OPTION} ${STATUS_CLASS[status]}`}
              >
                <span className="flex size-8 shrink-0 items-center justify-center rounded-full border border-border text-sm font-semibold">
                  {optionLabel(index)}
                </span>
                <span className="flex-1">{option}</span>
                {STATUS_TEXT[status] && <span className="text-sm font-medium">{STATUS_TEXT[status]}</span>}
              </button>
            </li>
          );
        })}
      </ul>
      {asking && <p className="mt-3 text-xs text-muted-foreground">También podés elegir con las teclas 1 a 4.</p>}

      <div aria-live="polite" className="mt-6">
        {state.phase === "waiting" && <p className="font-medium">Se acabó el tiempo…</p>}
        {state.phase === "submitting" && <p className="text-muted-foreground">Enviando respuesta…</p>}
        {state.phase === "error" && (
          <div>
            <p role="alert" className="text-destructive">
              {state.message}
            </p>
            <button
              type="button"
              onClick={onNext}
              className="mt-3 inline-flex h-10 cursor-pointer items-center rounded-md bg-primary px-4 text-sm font-medium text-primary-foreground hover:opacity-90"
            >
              {state.finished ? "Ver el resultado" : "Recargar la pregunta"}
            </button>
          </div>
        )}
        {state.phase === "answered" && (
          <div className="rounded-lg border border-border p-4">
            <p className="font-display text-xl font-bold">{resultTitle(state.result)}</p>
            <p className="mt-1">
              {state.result.points > 0 ? `+${state.result.points} puntos` : "0 puntos"}
              {" · "}
              <span className="text-muted-foreground">Total: {state.result.score}</span>
            </p>
            {state.result.points > 0 && (
              <p className="mt-1 text-sm text-muted-foreground">{pointsBreakdown(state.result).join(" · ")}</p>
            )}
            {state.result.explanation && <p className="mt-3 text-sm">{state.result.explanation}</p>}
            <button
              ref={nextRef}
              type="button"
              onClick={onNext}
              disabled={nextPending}
              className="mt-4 inline-flex h-10 cursor-pointer items-center rounded-md bg-primary px-4 text-sm font-medium text-primary-foreground hover:opacity-90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring disabled:cursor-not-allowed disabled:opacity-60"
            >
              {state.result.finished ? "Ver el resultado" : nextPending ? "Cargando…" : "Siguiente"}
            </button>
          </div>
        )}
      </div>
    </section>
  );
}
