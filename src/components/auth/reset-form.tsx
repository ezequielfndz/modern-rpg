"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useId, useState, useTransition } from "react";
import { AuthField } from "@/components/auth/auth-field";
import { LinkExpiredNotice } from "@/components/auth/link-expired-notice";
import { Button } from "@/components/ui/button";
import { authErrorMessage, isSessionMissing } from "@/lib/auth/errors";
import { fieldErrors, resetSchema } from "@/lib/auth/schemas";
import { createClient } from "@/lib/supabase/client";

// Elegir la contraseña nueva. Solo sirve con la sesión que abre el enlace del mail de recuperación.
export function ResetForm() {
  const uid = useId();
  const router = useRouter();
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [expired, setExpired] = useState(false);
  const [done, setDone] = useState(false);
  const [pending, startTransition] = useTransition();

  // Sin sesión de recuperación (enlace vencido, ya usado o página abierta a mano), el formulario no sirve.
  useEffect(() => {
    createClient()
      .auth.getUser()
      .then(({ data }) => {
        if (!data.user) setExpired(true);
      })
      .catch(() => {});
  }, []);

  function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFormError(null);

    const parsed = resetSchema.safeParse({ password, confirm });
    if (!parsed.success) return setErrors(fieldErrors(parsed.error));
    setErrors({});

    startTransition(async () => {
      try {
        const { error } = await createClient().auth.updateUser({ password: parsed.data.password });
        if (!error) {
          setDone(true);
          router.refresh();
        } else if (isSessionMissing(error)) {
          setExpired(true);
        } else {
          setFormError(authErrorMessage(error, "reset"));
        }
      } catch {
        setFormError(authErrorMessage(null, "reset"));
      }
    });
  }

  if (expired) return <LinkExpiredNotice />;

  if (done) {
    return (
      <div role="status" className="glass flex flex-col gap-3 rounded-xl p-6">
        <h2 className="font-display text-xl font-bold">Contraseña actualizada</h2>
        <p>Ya podés usar tu cuenta con la contraseña nueva.</p>
        <div>
          <Button asChild>
            <Link href="/">Ir al inicio</Link>
          </Button>
        </div>
      </div>
    );
  }

  return (
    <form onSubmit={onSubmit} noValidate className="flex flex-col gap-4">
      <AuthField
        id={`password-${uid}`}
        label="Contraseña nueva"
        type="password"
        value={password}
        onChange={setPassword}
        autoComplete="new-password"
        maxLength={72}
        error={errors.password}
        hint="Mínimo 8 caracteres."
      />
      <AuthField
        id={`confirm-${uid}`}
        label="Repetí la contraseña"
        type="password"
        value={confirm}
        onChange={setConfirm}
        autoComplete="new-password"
        maxLength={72}
        error={errors.confirm}
      />

      <div aria-live="polite" className="min-h-5">
        {formError && (
          <p role="alert" className="text-sm text-destructive">
            {formError}
          </p>
        )}
      </div>

      <Button type="submit" disabled={pending}>
        {pending ? "Guardando…" : "Guardar contraseña"}
      </Button>
    </form>
  );
}
