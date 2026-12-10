"use client";

import Link from "next/link";
import { useId, useState, useTransition } from "react";
import { AuthField } from "@/components/auth/auth-field";
import { CheckEmailNotice } from "@/components/auth/check-email-notice";
import { Button } from "@/components/ui/button";
import { authErrorMessage } from "@/lib/auth/errors";
import { confirmRedirect, withNext } from "@/lib/auth/redirect";
import { fieldErrors, registerSchema } from "@/lib/auth/schemas";
import { createClient } from "@/lib/supabase/client";

const LINK = "text-primary underline underline-offset-4";

// Registro con email. `next` ya viene validado por la página y viaja en el enlace del mail.
export function RegisterForm({ next }: { next: string }) {
  const uid = useId();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [acceptTerms, setAcceptTerms] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [sentTo, setSentTo] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFormError(null);

    const parsed = registerSchema.safeParse({ name, email, password, acceptTerms });
    if (!parsed.success) return setErrors(fieldErrors(parsed.error));
    setErrors({});

    startTransition(async () => {
      try {
        const data = parsed.data;
        const { error } = await createClient().auth.signUp({
          email: data.email,
          password: data.password,
          options: {
            data: { ...(data.name ? { full_name: data.name } : {}), terms_accepted_at: new Date().toISOString() },
            emailRedirectTo: confirmRedirect(window.location.origin, next),
          },
        });
        // Si el email ya tenía cuenta, Supabase tampoco da error: se ve igual que un alta nueva.
        if (error) setFormError(authErrorMessage(error, "register"));
        else setSentTo(data.email);
      } catch {
        setFormError(authErrorMessage(null, "register"));
      }
    });
  }

  if (sentTo) return <CheckEmailNotice email={sentTo} kind="signup" next={next} />;

  return (
    <form onSubmit={onSubmit} noValidate className="flex flex-col gap-4">
      <AuthField
        id={`name-${uid}`}
        label="Nombre"
        optional
        value={name}
        onChange={setName}
        autoComplete="name"
        maxLength={40}
        error={errors.name}
        hint="Es el que se ve en tus reseñas. Podés cambiarlo después."
      />
      <AuthField id={`email-${uid}`} label="Email" type="email" value={email} onChange={setEmail} autoComplete="email" error={errors.email} />
      <AuthField
        id={`password-${uid}`}
        label="Contraseña"
        type="password"
        value={password}
        onChange={setPassword}
        autoComplete="new-password"
        maxLength={72}
        error={errors.password}
        hint="Mínimo 8 caracteres."
      />

      <div className="flex flex-col gap-1.5">
        <label className="flex cursor-pointer items-start gap-2 text-sm">
          <input
            type="checkbox"
            checked={acceptTerms}
            onChange={(event) => setAcceptTerms(event.target.checked)}
            aria-invalid={errors.acceptTerms ? true : undefined}
            aria-describedby={errors.acceptTerms ? `terms-error-${uid}` : undefined}
            className="mt-0.5 size-4 shrink-0 cursor-pointer accent-[var(--primary)]"
          />
          Acepto los términos de uso y las reglas de la comunidad
        </label>
        {errors.acceptTerms && (
          <p id={`terms-error-${uid}`} className="text-sm text-destructive">
            {errors.acceptTerms}
          </p>
        )}
        <p className="text-sm text-muted-foreground">
          Leé los{" "}
          <Link href="/terminos" className={LINK}>
            términos
          </Link>{" "}
          y las{" "}
          <Link href="/reglas" className={LINK}>
            reglas de la comunidad
          </Link>{" "}
          antes de aceptar.
        </p>
      </div>

      {/* Captcha: lugar previsto, todavía sin usar (ver docs/superpowers/specs/2026-12-09-registro-email-design.md). */}

      <div aria-live="polite" className="min-h-5">
        {formError && (
          <p role="alert" className="text-sm text-destructive">
            {formError}
          </p>
        )}
      </div>

      <Button type="submit" disabled={pending}>
        {pending ? "Creando cuenta…" : "Crear cuenta"}
      </Button>

      <p className="text-sm text-muted-foreground">
        ¿Ya tenés cuenta?{" "}
        <Link href={withNext("/login", next)} className={LINK}>
          Ingresá
        </Link>
      </p>
    </form>
  );
}
