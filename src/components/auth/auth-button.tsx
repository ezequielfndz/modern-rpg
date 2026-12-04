import Link from "next/link";
import { signOut } from "@/lib/auth/actions";
import { getCurrentUser } from "@/lib/auth/session";

// Botón de sesión de la cabecera. Lee la sesión, así que se usa dentro de un <Suspense>.
export async function AuthButton() {
  const user = await getCurrentUser();

  if (!user) {
    return (
      <Link
        href="/login"
        className="inline-flex h-10 items-center rounded-md bg-primary px-4 text-sm font-semibold text-primary-foreground transition-opacity hover:opacity-90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
      >
        Iniciar sesión
      </Link>
    );
  }

  return (
    <div className="flex flex-wrap items-center gap-1 md:gap-2">
      <Link
        href="/mi-perfil"
        className="inline-flex h-10 items-center rounded-md px-3 text-sm font-medium text-muted-foreground transition-colors hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
      >
        Mi perfil
      </Link>
      <Link
        href="/aportes"
        className="inline-flex h-10 items-center rounded-md px-3 text-sm font-medium text-muted-foreground transition-colors hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
      >
        Mis aportes
      </Link>
      {user.role === "admin" && (
        <Link
          href="/admin/juegos"
          className="inline-flex h-10 items-center rounded-md px-3 text-sm font-medium text-muted-foreground transition-colors hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
        >
          Panel
        </Link>
      )}
      <form action={signOut}>
        <button
          type="submit"
          className="inline-flex h-10 items-center rounded-md border border-border px-4 text-sm font-medium transition-colors hover:bg-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
        >
          Cerrar sesión
        </button>
      </form>
    </div>
  );
}
