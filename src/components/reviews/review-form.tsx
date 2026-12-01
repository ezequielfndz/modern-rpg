"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, useTransition } from "react";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { saveReview } from "@/lib/reviews/actions";

type Props = {
  gameId: string;
  // La reseña propia, si ya existe: el formulario se rellena y pasa a editar.
  existing: { rating: number | null; body: string } | null;
};

const HELP: Record<string, string> = {
  body: "Escribí entre 20 y 2000 caracteres.",
  rating: "Elegí un número del 1 al 10, o dejalo sin puntuar.",
};

export function ReviewForm({ gameId, existing }: Props) {
  const router = useRouter();
  const formRef = useRef<HTMLFormElement>(null);
  const [errors, setErrors] = useState<Record<string, string[]>>({});
  const [saved, setSaved] = useState(false);
  const [pending, startTransition] = useTransition();

  // Al aparecer errores, el foco va al primer campo inválido.
  useEffect(() => {
    formRef.current?.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus();
  }, [errors]);

  function message(name: string): string | null {
    const list = errors[name];
    return list?.length ? (HELP[name] ?? list[0]) : null;
  }

  function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    setSaved(false);
    startTransition(async () => {
      const result = await saveReview(gameId, formData);
      if (!result.ok) {
        setErrors(result.errors);
        return;
      }
      setErrors({});
      setSaved(true);
      router.refresh();
    });
  }

  const bodyError = message("body");
  const ratingError = message("rating");

  return (
    <form
      id="review-form"
      ref={formRef}
      onSubmit={onSubmit}
      noValidate
      className="glass flex max-w-2xl scroll-mt-24 flex-col gap-4 rounded-xl p-6"
    >
      <h3 className="font-display text-xl font-semibold">
        {existing ? "Editar tu reseña" : "Escribir una reseña"}
      </h3>

      {errors.form && (
        <p role="alert" className="rounded-md border border-destructive/40 p-3 text-sm text-destructive">
          {errors.form[0]}
        </p>
      )}

      <div className="flex flex-col gap-2">
        <Label htmlFor="review-rating">Puntuación del 1 al 10 (opcional)</Label>
        <select
          id="review-rating"
          name="rating"
          defaultValue={existing?.rating ?? ""}
          aria-invalid={ratingError ? true : undefined}
          aria-describedby={ratingError ? "review-rating-error" : undefined}
          className="h-9 w-48 rounded-md border border-input bg-background px-3 text-sm outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50"
        >
          <option value="">Sin puntuación</option>
          {Array.from({ length: 10 }, (_, i) => i + 1).map((n) => (
            <option key={n} value={n}>
              {n}
            </option>
          ))}
        </select>
        {ratingError && (
          <p id="review-rating-error" className="text-sm text-destructive">
            {ratingError}
          </p>
        )}
      </div>

      <div className="flex flex-col gap-2">
        <Label htmlFor="review-body">Tu reseña</Label>
        <Textarea
          id="review-body"
          name="body"
          rows={6}
          defaultValue={existing?.body}
          aria-invalid={bodyError ? true : undefined}
          aria-describedby={bodyError ? "review-body-error" : "review-body-hint"}
        />
        <p id="review-body-hint" className="text-sm text-muted-foreground">
          Entre 20 y 2000 caracteres. Se muestra como texto simple.
        </p>
        {bodyError && (
          <p id="review-body-error" className="text-sm text-destructive">
            {bodyError}
          </p>
        )}
      </div>

      <div className="flex items-center gap-3">
        <Button type="submit" disabled={pending}>
          {pending ? "Guardando…" : existing ? "Guardar cambios" : "Publicar reseña"}
        </Button>
        {saved && (
          <p role="status" className="text-sm text-muted-foreground">
            Reseña guardada.
          </p>
        )}
      </div>
    </form>
  );
}
