"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, useTransition } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import type { Proposal, ProposalResult } from "@/lib/proposals/types";
import { coverProblem } from "@/lib/games/cover-upload";

type Props = {
  action: (formData: FormData) => Promise<ProposalResult>;
  submitLabel: string;
  proposal?: Proposal;
  coverUrl?: string | null;
};

// Mensajes en español para cada campo; la portada y el error general ya llegan en español.
const HELP: Record<string, string> = {
  title: "Escribí un título de hasta 120 caracteres.",
  studio: "Escribí el estudio, de hasta 120 caracteres.",
  release_year: "Ingresá un año entre 1980 y 2100.",
  platforms: "Indicá al menos una plataforma, separadas por comas.",
  genres: "Indicá al menos un género, separados por comas.",
  rights_confirmed: "Tenés que confirmar que la portada cumple las reglas.",
};

export function ProposalForm({ action, submitLabel, proposal, coverUrl = null }: Props) {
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
        router.push("/aportes");
        router.refresh();
        return;
      }
      setErrors(result.errors);
    });
  }

  return (
    <form ref={formRef} onSubmit={onSubmit} noValidate className="glass flex max-w-2xl flex-col gap-6 rounded-xl p-6">
      {errors.form && (
        <p role="alert" className="rounded-md border border-destructive/40 p-3 text-sm text-destructive">
          {errors.form[0]}
        </p>
      )}

      <div className="flex flex-col gap-2">
        <Label htmlFor="title">Título</Label>
        <Input {...field("title")} defaultValue={proposal?.title} maxLength={120} />
        {fieldError("title")}
      </div>

      <div className="flex flex-col gap-2">
        <Label htmlFor="studio">Estudio</Label>
        <Input {...field("studio")} defaultValue={proposal?.studio} maxLength={120} />
        {fieldError("studio")}
      </div>

      <div className="flex flex-col gap-2">
        <Label htmlFor="release_year">Año de lanzamiento</Label>
        <Input {...field("release_year")} type="number" min={1980} max={2100} defaultValue={proposal?.release_year} />
        {fieldError("release_year")}
      </div>

      <div className="flex flex-col gap-2">
        <Label htmlFor="platforms">Plataformas</Label>
        <Input {...field("platforms")} defaultValue={proposal?.platforms.join(", ")} placeholder="PC, PS5, Switch" />
        {fieldError("platforms")}
      </div>

      <div className="flex flex-col gap-2">
        <Label htmlFor="genres">Géneros</Label>
        <Input {...field("genres")} defaultValue={proposal?.genres.join(", ")} placeholder="Action RPG, Mundo abierto" />
        {fieldError("genres")}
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

      <div className="flex flex-col gap-2">
        <div className="flex items-start gap-3">
          <input
            {...field("rights_confirmed")}
            type="checkbox"
            className="mt-1 size-4 cursor-pointer accent-[var(--primary)]"
          />
          <Label htmlFor="rights_confirmed" className="cursor-pointer leading-snug">
            Confirmo que tengo derecho a usar esta imagen y que cumple las{" "}
            <Link href="/reglas" className="text-primary underline underline-offset-4">
              reglas del sitio
            </Link>
            .
          </Label>
        </div>
        {fieldError("rights_confirmed")}
      </div>

      <p className="text-sm text-muted-foreground">
        Un administrador revisa cada propuesta antes de publicarla. Vas a ver el estado en «Mis aportes».
      </p>

      <div className="flex gap-3">
        <Button type="submit" disabled={pending}>
          {pending ? "Enviando…" : submitLabel}
        </Button>
        <Button type="button" variant="ghost" disabled={pending} onClick={() => router.push("/aportes")}>
          Cancelar
        </Button>
      </div>
    </form>
  );
}
