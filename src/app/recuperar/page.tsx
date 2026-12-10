import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { RecoverForm } from "@/components/auth/recover-form";
import { isEmailLoginEnabled } from "@/lib/auth/email-login";

export const metadata: Metadata = {
  title: "Recuperar contraseña | Modern RPG",
  robots: { index: false },
};

export default function RecuperarPage() {
  // Mientras el correo no esté configurado (ver docs/guias/registro-con-email.md), la página no existe.
  if (!isEmailLoginEnabled()) notFound();

  return (
    <section className="mx-auto w-full max-w-md px-4 py-16">
      <h1 className="font-display text-3xl font-bold">Recuperar contraseña</h1>
      <p className="mt-3 text-muted-foreground">Ingresá tu email y te enviamos un enlace para elegir una contraseña nueva.</p>

      <div className="mt-8">
        <RecoverForm />
      </div>
    </section>
  );
}

