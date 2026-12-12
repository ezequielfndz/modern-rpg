"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, useTransition } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import type { AdminQuestionDetail, SaveResult } from "@/lib/trivia/admin";
import { optionLabel } from "@/lib/trivia/play";

type Props = {
  action: (formData: FormData) => Promise<SaveResult>;
  submitLabel: string;
  games: { id: string; title: string }[];
  question?: AdminQuestionDetail;
};

const HELP: Record<string, string> = {
  body: "Escribí la pregunta, de 5 a 300 caracteres.",
  option_0: "Escribí la opción A, de hasta 120 caracteres.",
  option_1: "Escribí la opción B, de hasta 120 caracteres.",
  option_2: "Escribí la opción C, de hasta 120 caracteres.",
  option_3: "Escribí la opción D, de hasta 120 caracteres.",
  options: "Las cuatro opciones tienen que ser distintas.",
  correct_index: "Elegí cuál es la respuesta correcta.",
  explanation: "La explicación puede tener hasta 400 caracteres.",
  game_id: "Elegí un juego de la lista o dejá «General».",
};

const SELECT = "h-10 w-full rounded-md border border-border bg-background px-3 text-sm";

// Alta y edición de una pregunta de la trivia.
export function QuestionForm({ action, submitLabel, games, question }: Props) {
  const router = useRouter();
  const formRef = useRef<HTMLFormElement>(null);
  const [errors, setErrors] = useState<Record<string, string[]>>({});
  const [pending, startTransition] = useTransition();

  // Al aparecer errores, el foco va al primer campo inválido.
  useEffect(() => {
    formRef.current?.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus();
  }, [errors]);

  function message(name: string): string | null {
    const list = errors[name];
    if (!list?.length) return null;
    return HELP[name] ?? list[0];
  }

  function field(name: string) {
    const invalid = message(name) !== null;
    return {
      id: name,
      name,
      "aria-invalid": invalid || undefined,
      "aria-describedby": invalid ? `${name}-error` : undefined,
    };
  }

  function fieldError(name: string) {
    const text = message(name);
    if (!text) return null;
    return (
      <p id={`${name}-error`} className="text-sm text-destructive">
        {text}
      </p>
    );
  }

  function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    startTransition(async () => {
      const result = await action(formData);
      if (result.ok) {
        router.push("/admin/trivia");
        router.refresh();
        return;
      }
      setErrors(result.errors);
    });
  }

  const correct = question?.correct_index ?? 0;

  return (
    <form ref={formRef} onSubmit={onSubmit} noValidate className="flex max-w-2xl flex-col gap-6">
      {errors.form && (
        <p role="alert" className="rounded-md border border-destructive/40 p-3 text-sm text-destructive">
          {errors.form[0]}
        </p>
      )}

      <div className="flex flex-col gap-2">
        <Label htmlFor="body">Pregunta</Label>
        <Textarea {...field("body")} defaultValue={question?.body} rows={3} maxLength={300} />
        {fieldError("body")}
      </div>

      <fieldset className="flex flex-col gap-4">
        <legend className="text-sm font-medium">Opciones y respuesta correcta</legend>
        {[0, 1, 2, 3].map((index) => (
          <div key={index} className="flex flex-col gap-2">
            <div className="flex items-center gap-3">
              <input
                type="radio"
                id={`correct_${index}`}
                name="correct_index"
                value={index}
                defaultChecked={index === correct}
                aria-label={`La opción ${optionLabel(index)} es la correcta`}
                className="size-4"
              />
              <Label htmlFor={`option_${index}`}>Opción {optionLabel(index)}</Label>
            </div>
            <Input {...field(`option_${index}`)} defaultValue={question?.options[index]} maxLength={120} />
            {fieldError(`option_${index}`)}
          </div>
        ))}
        {fieldError("options")}
        {fieldError("correct_index")}
        <p className="text-sm text-muted-foreground">Marcá con el círculo cuál es la correcta. En el juego las opciones salen mezcladas.</p>
      </fieldset>

      <div className="flex flex-col gap-2">
        <Label htmlFor="explanation">Explicación (opcional)</Label>
        <Textarea {...field("explanation")} defaultValue={question?.explanation ?? undefined} rows={3} maxLength={400} />
        {fieldError("explanation")}
      </div>

      <div className="flex flex-col gap-2">
        <Label htmlFor="game_id">Juego (opcional)</Label>
        <select {...field("game_id")} defaultValue={question?.game_id ?? ""} className={SELECT}>
          <option value="">General (de ningún juego en particular)</option>
          {games.map((game) => (
            <option key={game.id} value={game.id}>
              {game.title}
            </option>
          ))}
        </select>
        {fieldError("game_id")}
      </div>

      <div className="flex items-center gap-3">
        <input type="checkbox" id="published" name="published" defaultChecked={question?.published ?? true} className="size-4" />
        <Label htmlFor="published">Publicada (si no, queda como borrador y no sale en el juego)</Label>
      </div>

      <div className="flex gap-3">
        <Button type="submit" disabled={pending}>
          {pending ? "Guardando…" : submitLabel}
        </Button>
        <Button type="button" variant="ghost" disabled={pending} onClick={() => router.push("/admin/trivia")}>
          Cancelar
        </Button>
      </div>
    </form>
  );
}
