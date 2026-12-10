"use client";

import Link from "next/link";
import { useId, useState, useTransition } from "react";
import { AuthField } from "@/components/auth/auth-field";
import { CheckEmailNotice } from "@/components/auth/check-email-notice";
import { Button } from "@/components/ui/button";
import { authErrorMessage } from "@/lib/auth/errors";
import { confirmRedirect } from "@/lib/auth/redirect";
import { fieldErrors, recoverSchema } from "@/lib/auth/schemas";
import { createClient } from "@/lib/supabase/client";

// Pide el mail para elegir una contraseña nueva. Supabase no avisa si el email existe: la pantalla tampoco.
export function RecoverForm() {
  const uid = useId();
  const [email, setEmail] = useState("");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [sentTo, setSentTo] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFormError(null);

    const parsed = recoverSchema.safeParse({ email });
    if (!parsed.success) return setErrors(fieldErrors(parsed.error));
    setErrors({});

    startTransition(async () => {
      try {
        const { error } = await createClient().auth.resetPasswordForEmail(parsed.data.email, {
          redirectTo: confirmRedirect(window.location.origin, "/"),
        });
        if (error) setFormError(authErrorMessage(error, "recover"));
        else setSentTo(parsed.data.email);
      } catch {
        setFormError(authErrorMessage(null, "recover"));
      }
    });
  }

  if (sentTo) return <CheckEmailNotice email={sentTo} kind="recovery" next="/" />;

  return (
    <form onSubmit={onSubmit} noValidate className="flex flex-col gap-4">
      <AuthField id={`email-${uid}`} label="Email" type="email" value={email} onChange={setEmail} autoComplete="email" error={errors.email} />

      {/* Captcha: lugar previsto, todavía sin usar (ver docs/superpowers/specs/2026-12-09-registro-email-design.md). */}

      <div aria-live="polite" className="min-h-5">
        {formError && (
          <p role="alert" className="text-sm text-destructive">
            {formError}
          </p>
        )}
      </div>

      <Button type="submit" disabled={pending}>
        {pending ? "Enviando…" : "Enviar enlace"}
      </Button>

      <p className="text-sm">
        <Link href="/login" className="text-primary underline underline-offset-4">
          Volver a iniciar sesión
        </Link>
      </p>
    </form>
  );
}
