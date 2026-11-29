import Link from "next/link";
import { Suspense } from "react";
import { AuthButton } from "@/components/auth/auth-button";
import { ThemeToggle } from "./theme-toggle";

// Se agregan enlaces a medida que existen las páginas (Juegos llega en la Tarea 7).
const NAV: { href: string; label: string }[] = [];

export function Header() {
  return (
    <header className="sticky top-0 z-40 border-b border-border bg-background/85 backdrop-blur">
      <div className="mx-auto flex h-16 w-full max-w-6xl items-center justify-between gap-4 px-4">
        <Link
          href="/"
          className="font-display text-xl font-bold tracking-wide text-primary focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ring"
        >
          Modern RPG
        </Link>

        <div className="flex items-center gap-3">
          {NAV.length > 0 && (
            <nav aria-label="Principal">
              <ul className="flex items-center gap-4">
                {NAV.map((item) => (
                  <li key={item.href}>
                    <Link
                      href={item.href}
                      className="text-sm font-medium text-muted-foreground transition-colors hover:text-foreground"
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
          <ThemeToggle />
        </div>
      </div>
    </header>
  );
}
