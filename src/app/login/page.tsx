import type { Metadata } from "next";
import { Suspense } from "react";
import { LoginButtons } from "@/components/auth/login-buttons";
import { loginErrorMessage } from "@/lib/auth/errors";

export const metadata: Metadata = {
  title: "Iniciar sesión | Modern RPG",
};

export default function LoginPage({ searchParams }: PageProps<"/login">) {
  return (
    <section className="mx-auto w-full max-w-md px-4 py-16">
      <h1 className="font-display text-3xl font-bold">Iniciar sesión</h1>
      <p className="mt-3 text-muted-foreground">
        Con tu cuenta podrás reseñar y puntuar los juegos.
      </p>

      <Suspense fallback={null}>
        <LoginError searchParams={searchParams} />
      </Suspense>

      <div className="mt-8">
        <LoginButtons />
      </div>
    </section>
  );
}

async function LoginError({
  searchParams,
}: {
  searchParams: PageProps<"/login">["searchParams"];
}) {
  const { error } = await searchParams;
  const message = loginErrorMessage(error);
  if (!message) return null;

  return (
    <p role="alert" className="mt-6 text-sm text-primary">
      {message}
    </p>
  );
}
