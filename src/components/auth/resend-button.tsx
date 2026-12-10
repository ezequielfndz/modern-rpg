"use client";

import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { authErrorMessage } from "@/lib/auth/errors";
import { confirmRedirect } from "@/lib/auth/redirect";
import { createClient } from "@/lib/supabase/client";

const WAIT_SECONDS = 60;

type Props = {
  email: string;
  kind: "signup" | "recovery";
  next?: string;
  // Segundos de espera al empezar. Tras enviar un mail son 60; si todavía no se mandó ninguno, 0.
  initialWait?: number;
};

// Pide otro mail. Espera 60 segundos entre envíos para no gastar el límite de mails por hora.
export function ResendButton({ email, kind, next = "/", initialWait = WAIT_SECONDS }: Props) {
  const [wait, setWait] = useState(initialWait);
  const [sending, setSending] = useState(false);
  const [status, setStatus] = useState<{ ok: boolean; text: string } | null>(null);

  useEffect(() => {
    if (wait <= 0) return;
    const timer = setTimeout(() => setWait((seconds) => seconds - 1), 1000);
    return () => clearTimeout(timer);
  }, [wait]);

  async function resend() {
    setSending(true);
    setStatus(null);
    const context = kind === "signup" ? "register" : "recover";
    try {
      const { origin } = window.location;
      const auth = createClient().auth;
      const { error } =
        kind === "signup"
          ? await auth.resend({ type: "signup", email, options: { emailRedirectTo: confirmRedirect(origin, next) } })
          : await auth.resetPasswordForEmail(email, { redirectTo: confirmRedirect(origin, "/") });

      if (error) {
        setStatus({ ok: false, text: authErrorMessage(error, context) });
      } else {
        setStatus({ ok: true, text: "Listo, te enviamos otro mail." });
        setWait(WAIT_SECONDS);
      }
    } catch {
      setStatus({ ok: false, text: authErrorMessage(null, context) });
    } finally {
      setSending(false);
    }
  }

  return (
    <div className="flex flex-col gap-2">
      <div>
        <Button type="button" variant="outline" disabled={wait > 0 || sending} onClick={resend}>
          {wait > 0 ? `Reenviar en ${wait} s` : sending ? "Enviando…" : "Reenviar el mail"}
        </Button>
      </div>
      <p aria-live="polite" className={status && !status.ok ? "text-sm text-destructive" : "text-sm text-muted-foreground"}>
        {status?.text}
      </p>
    </div>
  );
}
