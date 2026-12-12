import Link from "next/link";
import { Suspense } from "react";
import { AuthButton } from "@/components/auth/auth-button";
import { ThemeToggle } from "./theme-toggle";

const NAV: { href: string; label: string }[] = [
  { href: "/juegos", label: "Juegos" },
  { href: "/discusiones", label: "Comunidad" },
  { href: "/trivia", label: "Trivia" },
];

// En pantallas chicas la cabecera tiene dos filas: logo y tema arriba, enlaces abajo.
// Desde md vuelve a una sola fila.
export function Header() {
  return (
    <header className="sticky top-0 z-40 border-b border-border bg-background/85 backdrop-blur">
      <div className="mx-auto flex w-full max-w-6xl flex-wrap items-center justify-between gap-x-4 gap-y-1 px-4 py-2 md:h-16 md:py-0">
        <Link
          href="/"
          className="order-1 font-display text-xl font-bold tracking-wide text-primary focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ring"
        >
          Modern RPG
        </Link>

        <div className="order-3 flex w-full flex-wrap items-center gap-x-1 gap-y-1 md:order-2 md:ml-auto md:w-auto md:gap-3">
          {NAV.length > 0 && (
            <nav aria-label="Principal">
              <ul className="flex items-center gap-4">
                {NAV.map((item) => (
                  <li key={item.href}>
                    <Link
                      href={item.href}
                      className="inline-flex h-10 items-center px-2 text-sm font-medium text-muted-foreground transition-colors hover:text-foreground md:px-0"
                    >
                      {item.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </nav>
          )}
          {/* La sesión se lee al momento de la petición, por eso va dentro de Suspense. */}
          <Suspense fallback={<div className="h-10 w-32" aria-hidden="true" />}>
            <AuthButton />
          </Suspense>
        </div>

        <div className="order-2 md:order-3">
          <ThemeToggle />
        </div>
      </div>
    </header>
  );
}
