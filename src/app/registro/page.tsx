import type { Metadata } from "next";
import { notFound } from "next/navigation";
import Link from "next/link";
import { Suspense } from "react";
import { RegisterForm } from "@/components/auth/register-form";
import { isEmailLoginEnabled } from "@/lib/auth/email-login";
import { safeNextPath } from "@/lib/auth/next-path";

export const metadata: Metadata = {
  title: "Crear cuenta | Modern RPG",
  robots: { index: false },
};

export default function RegistroPage({ searchParams }: PageProps<"/registro">) {
  // Mientras el correo no esté configurado (ver docs/guias/registro-con-email.md), la página no existe.
  if (!isEmailLoginEnabled()) notFound();

  return (
    <section className="mx-auto w-full max-w-md px-4 py-16">
      <h1 className="font-display text-3xl font-bold">Crear cuenta</h1>
      <p className="mt-3 text-muted-foreground">Con tu cuenta podés reseñar y puntuar los juegos y participar en la comunidad.</p>
      <p className="mt-2 text-sm text-muted-foreground">
        ¿Preferís GitHub o Google?{" "}
        <Link href="/login" className="text-primary underline underline-offset-4">
          Entrá desde la página de inicio de sesión
        </Link>
        .
      </p>

      <div className="mt-8">
        <Suspense fallback={null}>
          <RegisterSection searchParams={searchParams} />
        </Suspense>
      </div>
    </section>
  );
}
async function RegisterSection({ searchParams }: { searchParams: PageProps<"/registro">["searchParams"] }) {
  const { next } = await searchParams;
  return <RegisterForm next={safeNextPath(typeof next === "string" ? next : undefined)} />;
}
