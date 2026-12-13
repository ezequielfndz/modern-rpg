"use client";

import { useRouter } from "next/navigation";
import { useCallback, useEffect, useReducer, useRef, useState, useTransition } from "react";
import { answerQuestion } from "@/lib/trivia/actions";
import { INITIAL_STATE, optionFromKey, playReducer } from "@/lib/trivia/play";
import type { TriviaQuestion } from "@/lib/trivia/types";
import { QuestionCard } from "./question-card";

// Cuánto se espera después de que se acaba el tiempo antes de cerrar la pregunta: mayor que la tolerancia de red
// de la base (1 s), así la base la cuenta como vencida.
const EXPIRE_WAIT_MS = 1500;

// Una pregunta en juego. El reloj de acá es solo visual: el tiempo que vale es el que mide la base.
// La página lo monta con key={pos}, así cada pregunta arranca con estado nuevo.
export function TriviaPlayer({ runId, question }: { runId: string; question: TriviaQuestion }) {
  const router = useRouter();
  const [state, dispatch] = useReducer(playReducer, INITIAL_STATE);
  const [secondsLeft, setSecondsLeft] = useState(question.secondsLeft);
  const [nextPending, startTransition] = useTransition();
  const phaseRef = useRef(state.phase);
  const nextRef = useRef<HTMLButtonElement>(null);
  const headingRef = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    phaseRef.current = state.phase;
  }, [state.phase]);

  // Reloj: baja mientras se espera la respuesta y se congela al elegir.
  useEffect(() => {
    const end = Date.now() + question.secondsLeft * 1000;
    const id = setInterval(() => {
      if (phaseRef.current !== "asking") return;
      const left = Math.max(0, (end - Date.now()) / 1000);
      setSecondsLeft(left);
      if (left <= 0) dispatch({ type: "expire" });
    }, 100);
    return () => clearInterval(id);
  }, [question.secondsLeft]);

  const submit = useCallback(
    async (option: number, chosen: number | null) => {
      const result = await answerQuestion(runId, option);
      if (result.ok) {
        dispatch({ type: "answered", chosen, result });
      } else {
        dispatch({ type: "failed", message: result.error, finished: result.finished });
      }
    },
    [runId],
  );

  const choose = useCallback(
    (option: number) => {
      if (phaseRef.current !== "asking") return;
      // Se marca ya, sin esperar al render: dos teclas seguidas no mandan dos respuestas.
      phaseRef.current = "submitting";
      dispatch({ type: "choose", option });
      void submit(option, option);
    },
    [submit],
  );

  // Sin respuesta: se espera un momento y se manda cualquier opción; la base la cuenta como fuera de tiempo.
  useEffect(() => {
    if (state.phase !== "waiting") return;
    const id = setTimeout(() => {
      dispatch({ type: "send" });
      void submit(0, null);
    }, EXPIRE_WAIT_MS);
    return () => clearTimeout(id);
  }, [state.phase, submit]);

  // Teclas 1 a 4.
  useEffect(() => {
    function onKey(event: KeyboardEvent) {
      if (event.ctrlKey || event.metaKey || event.altKey) return;
      const option = optionFromKey(event.key);
      if (option !== null) choose(option);
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [choose]);

  // Cada pregunta es un componente nuevo (key={pos}): el foco va al enunciado para que se lea la pregunta nueva
  // y no se pierda el lugar cuando desaparece el botón "Siguiente".
  useEffect(() => {
    headingRef.current?.focus();
  }, []);

  // Al responder, el foco pasa a "Siguiente" para seguir con el teclado.
  useEffect(() => {
    if (state.phase === "answered") nextRef.current?.focus();
  }, [state.phase]);

  function next() {
    if (state.phase === "answered" && state.result.finished) {
      router.push(`/trivia/resultado/${runId}`);
    } else if (state.phase === "error" && state.finished) {
      router.push(`/trivia/resultado/${runId}`);
    } else {
      startTransition(() => router.refresh());
    }
  }

  return (
    <QuestionCard
      question={question}
      state={state}
      secondsLeft={secondsLeft}
      onChoose={choose}
      onNext={next}
      nextPending={nextPending}
      nextRef={nextRef}
      headingRef={headingRef}
    />
  );
}
