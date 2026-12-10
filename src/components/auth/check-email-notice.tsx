"use client";

import Link from "next/link";
import { useEffect, useRef } from "react";
import { ResendButton } from "@/components/auth/resend-button";
import { withNext } from "@/lib/auth/redirect";

const LINK = "text-primary underline underline-offset-4";

type Props = { email: string; kind: "signup" | "recovery"; next: string };

// Pantalla de «Revisá tu correo». Dice lo mismo exista o no la cuenta, para no revelar quién tiene una.
export function CheckEmailNotice({ email, kind, next }: Props) {
  const heading = useRef<HTMLHeadingElement>(null);

  // El foco pasa al título para que quien usa lector de pantalla se entere del cambio.
  useEffect(() => {
    heading.current?.focus();
  }, []);

  return (
    <div className="glass flex flex-col gap-4 rounded-xl p-6">
      <div role="status" className="flex flex-col gap-3">
        <h2 ref={heading} tabIndex={-1} className="font-display text-2xl font-bold outline-none">
          Revisá tu correo
        </h2>
        {kind === "signup" ? (
          <>
            <p>
              Te enviamos un enlace a <strong>{email}</strong> para confirmar tu cuenta. Puede tardar unos minutos y a veces cae en la carpeta de spam.
            </p>
            <p className="text-sm text-muted-foreground">
              Si ya tenías una cuenta con este email, podés{" "}
              <Link href={withNext("/login", next)} className={LINK}>
                ingresar
              </Link>{" "}
              o{" "}
              <Link href="/recuperar" className={LINK}>
                recuperar tu contraseña
              </Link>
              .
            </p>
          </>
        ) : (
          <p>
            Si hay una cuenta con <strong>{email}</strong>, te enviamos un enlace para elegir una contraseña nueva. Puede tardar unos minutos y a veces cae en la carpeta de spam.
          </p>
        )}
      </div>
      <ResendButton email={email} kind={kind} next={next} />
    </div>
  );
}
