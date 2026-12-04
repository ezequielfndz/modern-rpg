import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";
import { getCurrentUser } from "@/lib/auth/session";
import { getProfileById } from "@/lib/profiles/queries";

export const metadata: Metadata = {
  title: "Mi perfil | Modern RPG",
  robots: { index: false },
};

// Atajo de la cabecera: lleva al perfil público de quien tiene la sesión (ahí está el botón "Editar perfil").
export default function MyProfilePage() {
  return (
    <div className="mx-auto w-full max-w-6xl px-4 py-10">
      <Suspense fallback={<p className="text-muted-foreground">Cargando tu perfil…</p>}>
        <GoToProfile />
      </Suspense>
    </div>
  );
}

async function GoToProfile(): Promise<never> {
  await connection();
  const user = await getCurrentUser();
  if (!user) redirect(`/login?next=${encodeURIComponent("/mi-perfil")}`);

  const profile = await getProfileById(user.id);
  // Sin perfil todavía (caso raro): la pantalla de edición explica qué hacer.
  if (!profile) redirect("/perfil");

  redirect(`/u/${profile.username}`);
}
