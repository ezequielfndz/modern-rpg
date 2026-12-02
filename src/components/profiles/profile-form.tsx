"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, useTransition } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { saveProfile } from "@/lib/profiles/actions";

type Props = {
  profile: {
    display_name: string | null;
    username: string;
    bio: string | null;
    favorite_characters: string[];
  };
};

// Los mismos límites que profileInputSchema y que los checks de la tabla profiles.
export function ProfileForm({ profile }: Props) {
  const router = useRouter();
  const formRef = useRef<HTMLFormElement>(null);
  const [errors, setErrors] = useState<Record<string, string[]>>({});
  const [savedUsername, setSavedUsername] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  // Al aparecer errores, el foco va al primer campo inválido.
  useEffect(() => {
    formRef.current?.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus();
  }, [errors]);

  function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    setSavedUsername(null);
    startTransition(async () => {
      const result = await saveProfile(formData);
      if (!result.ok) {
        setErrors(result.errors);
        return;
      }
      setErrors({});
      setSavedUsername(result.username);
      router.refresh();
    });
  }

  const error = (name: string) => errors[name]?.[0] ?? null;
  const nameError = error("display_name");
  const usernameError = error("username");
  const bioError = error("bio");
  const charactersError = error("favorite_characters");
  const characters = [0, 1, 2].map((i) => profile.favorite_characters[i] ?? "");

  return (
    <form
      ref={formRef}
      onSubmit={onSubmit}
      noValidate
      className="glass flex max-w-2xl flex-col gap-5 rounded-xl p-6"
    >
      {errors.form && (
        <p role="alert" className="rounded-md border border-destructive/40 p-3 text-sm text-destructive">
          {errors.form[0]}
        </p>
      )}

      <div className="flex flex-col gap-2">
        <Label htmlFor="profile-display-name">Nombre</Label>
        <Input
          id="profile-display-name"
          name="display_name"
          defaultValue={profile.display_name ?? ""}
          maxLength={40}
          aria-invalid={nameError ? true : undefined}
          aria-describedby={nameError ? "profile-display-name-error" : undefined}
        />
        {nameError && (
          <p id="profile-display-name-error" className="text-sm text-destructive">
            {nameError}
          </p>
        )}
      </div>

      <div className="flex flex-col gap-2">
        <Label htmlFor="profile-username">Usuario</Label>
        <Input
          id="profile-username"
          name="username"
          defaultValue={profile.username}
          maxLength={20}
          autoCapitalize="none"
          autoComplete="off"
          spellCheck={false}
          aria-invalid={usernameError ? true : undefined}
          aria-describedby={usernameError ? "profile-username-error" : "profile-username-hint"}
        />
        <p id="profile-username-hint" className="text-sm text-muted-foreground">
          De 3 a 20 letras minúsculas, números o guion bajo. Es la dirección de tu perfil.
        </p>
        {usernameError && (
          <p id="profile-username-error" className="text-sm text-destructive">
            {usernameError}
          </p>
        )}
      </div>

      <div className="flex flex-col gap-2">
        <Label htmlFor="profile-bio">Descripción</Label>
        <Textarea
          id="profile-bio"
          name="bio"
          rows={4}
          maxLength={280}
          defaultValue={profile.bio ?? ""}
          aria-invalid={bioError ? true : undefined}
          aria-describedby={bioError ? "profile-bio-error" : "profile-bio-hint"}
        />
        <p id="profile-bio-hint" className="text-sm text-muted-foreground">
          Hasta 280 caracteres. Se muestra como texto simple.
        </p>
        {bioError && (
          <p id="profile-bio-error" className="text-sm text-destructive">
            {bioError}
          </p>
        )}
      </div>

      <fieldset className="flex flex-col gap-2">
        <legend className="text-sm font-medium">Personajes favoritos (hasta 3)</legend>
        {characters.map((value, i) => (
          <Input
            key={i}
            name="favorite_characters"
            defaultValue={value}
            maxLength={40}
            aria-label={`Personaje favorito ${i + 1}`}
            aria-invalid={charactersError ? true : undefined}
          />
        ))}
        {charactersError && <p className="text-sm text-destructive">{charactersError}</p>}
      </fieldset>

      <div className="flex flex-wrap items-center gap-3">
        <Button type="submit" disabled={pending}>
          {pending ? "Guardando…" : "Guardar cambios"}
        </Button>
        {savedUsername && (
          <p role="status" className="text-sm text-muted-foreground">
            Perfil guardado.{" "}
            <Link href={`/u/${savedUsername}`} className="text-primary underline underline-offset-4">
              Ver mi perfil
            </Link>
          </p>
        )}
      </div>
    </form>
  );
}
