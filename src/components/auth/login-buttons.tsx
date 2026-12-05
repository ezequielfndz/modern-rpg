"use client";

import { useState } from "react";
import { safeNextPath } from "@/lib/auth/next-path";
import { createClient } from "@/lib/supabase/client";

type Provider = "github" | "google";

// Google se muestra solo si NEXT_PUBLIC_GOOGLE_LOGIN=1, o sea, cuando ya está activado en Supabase
// (ver docs/guias/login-con-google.md). Así el botón nunca aparece antes de funcionar.
function availableProviders(): { id: Provider; label: string }[] {
  const providers: { id: Provider; label: string }[] = [];
  if (process.env.NEXT_PUBLIC_GOOGLE_LOGIN === "1") {
    providers.push({ id: "google", label: "Continuar con Google" });
  }
  providers.push({ id: "github", label: "Continuar con GitHub" });
  return providers;
}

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
      {availableProviders().map((provider) => (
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
