"use client";

import { useState } from "react";
import { safeNextPath } from "@/lib/auth/next-path";
import { createClient } from "@/lib/supabase/client";

type Provider = "github" | "google";

// Google se agrega a esta lista cuando esté configurado en Supabase.
const PROVIDERS: { id: Provider; label: string }[] = [
  { id: "github", label: "Continuar con GitHub" },
];

export function LoginButtons() {
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState<Provider | null>(null);

  async function signIn(provider: Provider) {
    setError(null);
    setPending(provider);

    // La página a la que volver se lee al hacer clic, ya con el parámetro "next" validado.
    const next = safeNextPath(
      new URLSearchParams(window.location.search).get("next"),
    );

    const { error: authError } = await createClient().auth.signInWithOAuth({
      provider,
      options: {
        redirectTo: `${window.location.origin}/auth/callback?next=${encodeURIComponent(next)}`,
      },
    });

    // Si todo sale bien, el navegador ya está yendo al proveedor.
    if (authError) {
      setError("No se pudo iniciar el acceso. Intenta de nuevo.");
      setPending(null);
    }
  }

  return (
    <div className="flex flex-col gap-3">
      {PROVIDERS.map((provider) => (
        <button
          key={provider.id}
          type="button"
          onClick={() => signIn(provider.id)}
          disabled={pending !== null}
          className="inline-flex h-11 items-center justify-center rounded-md border border-border bg-card px-4 font-medium text-card-foreground transition-colors hover:bg-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring disabled:opacity-60"
        >
          {pending === provider.id ? "Redirigiendo…" : provider.label}
        </button>
      ))}
      {error && (
        <p role="alert" className="text-sm text-primary">
          {error}
        </p>
      )}
    </div>
  );
}
