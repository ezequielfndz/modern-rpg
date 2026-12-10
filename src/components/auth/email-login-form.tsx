"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useId, useState, useTransition } from "react";
import { AuthField } from "@/components/auth/auth-field";
import { ResendButton } from "@/components/auth/resend-button";
import { Button } from "@/components/ui/button";
import { authErrorMessage, isUnconfirmed } from "@/lib/auth/errors";
import { withNext } from "@/lib/auth/redirect";
import { fieldErrors, loginSchema } from "@/lib/auth/schemas";
import { createClient } from "@/lib/supabase/client";

const LINK = "text-primary underline underline-offset-4";

// Ingreso con email y contraseña. `next` ya viene validado por la página.
export function EmailLoginForm({ next }: { next: string }) {
  const uid = useId();
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [unconfirmed, setUnconfirmed] = useState(false);
  const [pending, startTransition] = useTransition();

  function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFormError(null);
    setUnconfirmed(false);

    const parsed = loginSchema.safeParse({ email, password });
    if (!parsed.success) return setErrors(fieldErrors(parsed.error));
    setErrors({});

    startTransition(async () => {
      try {
        const { error } = await createClient().auth.signInWithPassword(parsed.data);
        if (error) {
          setFormError(authErrorMessage(error, "login"));
          setUnconfirmed(isUnconfirmed(error));
          return;
        }
        router.push(next);
        router.refresh();
      } catch {
        setFormError(authErrorMessage(null, "login"));
      }
    });
  }

  return (
    <form onSubmit={onSubmit} noValidate className="flex flex-col gap-4">
      <AuthField id={`email-${uid}`} label="Email" type="email" value={email} onChange={setEmail} autoComplete="email" error={errors.email} />
      <AuthField
        id={`password-${uid}`}
        label="Contraseña"
        type="password"
        value={password}
        onChange={setPassword}
        autoComplete="current-password"
        error={errors.password}
      />

      {/* Captcha: lugar previsto, todavía sin usar (ver docs/superpowers/specs/2026-12-09-registro-email-design.md). */}

      <div aria-live="polite" className="min-h-5">
        {formError && (
          <p role="alert" className="text-sm text-destructive">
            {formError}
          </p>
        )}
      </div>

      {unconfirmed && <ResendButton email={email.trim().toLowerCase()} kind="signup" next={next} initialWait={0} />}

      <Button type="submit" disabled={pending}>
        {pending ? "Entrando…" : "Entrar"}
      </Button>

      <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 text-sm">
        <Link href="/recuperar" className={LINK}>
          Olvidé mi contraseña
        </Link>
        <span className="text-muted-foreground">
          ¿No tenés cuenta?{" "}
          <Link href={withNext("/registro", next)} className={LINK}>
            Registrate
          </Link>
        </span>
      </div>
    </form>
  );
}
