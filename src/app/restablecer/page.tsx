import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ResetForm } from "@/components/auth/reset-form";
import { isEmailLoginEnabled } from "@/lib/auth/email-login";

export const metadata: Metadata = {
  title: "Contraseña nueva | Modern RPG",
  robots: { index: false },
};

export default function RestablecerPage() {
  // Mientras el correo no esté configurado (ver docs/guias/registro-con-email.md), la página no existe.
  if (!isEmailLoginEnabled()) notFound();

  return (
    <section className="mx-auto w-full max-w-md px-4 py-16">
      <h1 className="font-display text-3xl font-bold">Elegí una contraseña nueva</h1>
      <p className="mt-3 text-muted-foreground">Es la que vas a usar para entrar con tu email.</p>

      <div className="mt-8">
        <ResetForm />
      </div>
    </section>
  );
}

