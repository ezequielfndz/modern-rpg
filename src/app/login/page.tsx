import type { Metadata } from "next";
import { Suspense } from "react";
import { EmailLoginForm } from "@/components/auth/email-login-form";
import { LoginButtons } from "@/components/auth/login-buttons";
import { isEmailLoginEnabled } from "@/lib/auth/email-login";
import { loginErrorMessage } from "@/lib/auth/errors";
import { safeNextPath } from "@/lib/auth/next-path";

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

      {isEmailLoginEnabled() && (
        <>
          <div role="separator" className="my-6 flex items-center gap-3 text-sm text-muted-foreground">
            <span aria-hidden="true" className="h-px flex-1 bg-border" />
            o con tu email
            <span aria-hidden="true" className="h-px flex-1 bg-border" />
          </div>
          <Suspense fallback={null}>
            <EmailLoginSection searchParams={searchParams} />
          </Suspense>
        </>
      )}
    </section>
  );
}

async function EmailLoginSection({
  searchParams,
}: {
  searchParams: PageProps<"/login">["searchParams"];
}) {
  const { next } = await searchParams;
  return <EmailLoginForm next={safeNextPath(typeof next === "string" ? next : undefined)} />;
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
