"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, useTransition } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import type { GameRow, SaveResult } from "@/lib/games/types";
import { coverProblem } from "@/lib/games/cover-upload";

type Props = {
  action: (formData: FormData) => Promise<SaveResult>;
  submitLabel: string;
  game?: GameRow;
  coverUrl?: string | null;
  // Juego propuesto por la comunidad: puntaje y reseña del editor son opcionales.
  optionalReview?: boolean;
};

// Mensajes en español para cada campo; la portada y el error general ya llegan en español.
const HELP: Record<string, string> = {
  title: "Escribí un título de hasta 120 caracteres.",
  studio: "Escribí el estudio, de hasta 120 caracteres.",
  release_year: "Ingresá un año entre 1980 y 2100.",
  rating: "El puntaje es un número entero del 1 al 10.",
  platforms: "Indicá al menos una plataforma, separadas por comas.",
  genres: "Indicá al menos un género, separados por comas.",
  review_body: "La reseña puede tener hasta 20.000 caracteres.",
};

export function GameForm({ action, submitLabel, game, coverUrl = null, optionalReview = false }: Props) {
  const router = useRouter();
  const formRef = useRef<HTMLFormElement>(null);
  const blobUrl = useRef<string | null>(null);
  const [errors, setErrors] = useState<Record<string, string[]>>({});
  const [preview, setPreview] = useState<string | null>(coverUrl);
  const [pending, startTransition] = useTransition();

  // Al aparecer errores, el foco va al primer campo inválido.
  useEffect(() => {
    formRef.current?.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus();
  }, [errors]);

  // Libera la vista previa temporal al salir.
  useEffect(() => {
    return () => {
      if (blobUrl.current) URL.revokeObjectURL(blobUrl.current);
    };
  }, []);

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

  function onCoverChange(event: React.ChangeEvent<HTMLInputElement>) {
    if (blobUrl.current) URL.revokeObjectURL(blobUrl.current);
    const file = event.target.files?.[0];
    const problem = file ? coverProblem(file) : null;
    if (problem) {
      // Una imagen que no sirve nunca llega al servidor: se descarta acá y se explica el motivo.
      event.target.value = "";
      blobUrl.current = null;
      setPreview(coverUrl);
      setErrors((prev) => ({ ...prev, cover: [problem] }));
      return;
    }
    setErrors((prev) => Object.fromEntries(Object.entries(prev).filter(([key]) => key !== "cover")));
    if (file) {
      blobUrl.current = URL.createObjectURL(file);
      setPreview(blobUrl.current);
    } else {
      blobUrl.current = null;
      setPreview(coverUrl);
    }
  }

  function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    startTransition(async () => {
      const result = await action(formData);
      if (result.ok) {
        router.push("/admin/juegos");
        router.refresh();
        return;
      }
      setErrors(result.errors);
    });
  }

  return (
    <form ref={formRef} onSubmit={onSubmit} noValidate className="flex max-w-2xl flex-col gap-6">
      {errors.form && (
        <p role="alert" className="rounded-md border border-destructive/40 p-3 text-sm text-destructive">
          {errors.form[0]}
        </p>
      )}

      {optionalReview && (
        <>
          <input type="hidden" name="from_community" value="1" />
          <p className="rounded-md border border-border p-3 text-sm text-muted-foreground">
            Juego propuesto por la comunidad: el puntaje y la reseña son opcionales.
          </p>
        </>
      )}

      <div className="flex flex-col gap-2">
        <Label htmlFor="title">Título</Label>
        <Input {...field("title")} defaultValue={game?.title} maxLength={120} />
        {fieldError("title")}
      </div>

      <div className="flex flex-col gap-2">
        <Label htmlFor="studio">Estudio</Label>
        <Input {...field("studio")} defaultValue={game?.studio} maxLength={120} />
        {fieldError("studio")}
      </div>

      <div className="grid gap-6 sm:grid-cols-2">
        <div className="flex flex-col gap-2">
          <Label htmlFor="release_year">Año de lanzamiento</Label>
          <Input {...field("release_year")} type="number" min={1980} max={2100} defaultValue={game?.release_year} />
          {fieldError("release_year")}
        </div>
        <div className="flex flex-col gap-2">
          <Label htmlFor="rating">Puntaje (1 a 10{optionalReview ? ", opcional" : ""})</Label>
          <Input {...field("rating")} type="number" min={1} max={10} step={1} defaultValue={game?.rating ?? undefined} />
          {fieldError("rating")}
        </div>
      </div>

      <div className="flex flex-col gap-2">
        <Label htmlFor="platforms">Plataformas</Label>
        <Input {...field("platforms")} defaultValue={game?.platforms.join(", ")} placeholder="PC, PS5, Switch" />
        {fieldError("platforms")}
      </div>

      <div className="flex flex-col gap-2">
        <Label htmlFor="genres">Géneros</Label>
        <Input {...field("genres")} defaultValue={game?.genres.join(", ")} placeholder="Action RPG, Mundo abierto" />
        {fieldError("genres")}
      </div>

      <div className="flex flex-col gap-2">
        <Label htmlFor="review_body">Reseña{optionalReview ? " (opcional)" : ""}</Label>
        <Textarea {...field("review_body")} defaultValue={game?.review_body ?? undefined} rows={10} />
        {fieldError("review_body")}
      </div>

      <div className="flex flex-col gap-2">
        <Label htmlFor="cover">Portada (JPG, PNG o WebP, hasta 4 MB)</Label>
        <Input {...field("cover")} type="file" accept="image/jpeg,image/png,image/webp" onChange={onCoverChange} />
        {fieldError("cover")}
        {preview && (
          // Vista previa del archivo elegido o de la portada actual; next/image no sirve para blobs.
          // eslint-disable-next-line @next/next/no-img-element
          <img src={preview} alt="Vista previa de la portada" className="mt-2 h-48 w-auto rounded-md border border-border object-cover" />
        )}
      </div>

      <div className="flex gap-3">
        <Button type="submit" disabled={pending}>
          {pending ? "Guardando…" : submitLabel}
        </Button>
        <Button type="button" variant="ghost" disabled={pending} onClick={() => router.push("/admin/juegos")}>
          Cancelar
        </Button>
      </div>
    </form>
  );
}
