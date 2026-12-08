import Link from "next/link";

const COLUMNS: { title: string; links: { href: string; label: string; external?: boolean }[] }[] = [
  {
    title: "Explorar",
    links: [{ href: "/juegos", label: "Juegos" }],
  },
  {
    title: "Comunidad",
    links: [
      { href: "/discusiones", label: "Discusiones" },
      { href: "/sugerencias", label: "Sugerencias" },
      { href: "/login", label: "Iniciar sesión" },
      { href: "/semana", label: "Reseña de la semana" },
      { href: "/aportes/nuevo", label: "Proponer un juego" },
      { href: "/reglas", label: "Reglas de la comunidad" },
    ],
  },
  {
    title: "Proyecto",
    links: [
      {
        href: "https://github.com/ezequielfndz/modern-rpg",
        label: "Código en GitHub",
        external: true,
      },
      { href: "/privacidad", label: "Política de privacidad" },
      { href: "/terminos", label: "Términos del servicio" },
    ],
  },
];

export function Footer() {
  return (
    <footer className="relative mt-16 overflow-hidden border-t border-border">
      <div className="footer-glow absolute inset-0" aria-hidden="true" />

      <div className="relative mx-auto w-full max-w-6xl px-4 pt-14 pb-8">
        {/* Nombre grande, solo decorativo */}
        <p
          aria-hidden="true"
          className="select-none font-display text-[clamp(2.25rem,10.5vw,8rem)] leading-none font-bold tracking-wide text-foreground/10"
        >
          MODERN RPG
        </p>

        <nav aria-label="Pie de página" className="mt-8 grid gap-4 sm:grid-cols-3">
          {COLUMNS.map((column) => (
            <div key={column.title} className="glass rounded-xl p-5">
              <h2 className="font-display text-lg font-semibold">{column.title}</h2>
              <ul className="mt-3 flex flex-col gap-2 text-sm">
                {column.links.map((link) => (
                  <li key={link.href}>
                    {link.external ? (
                      <a
                        href={link.href}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-muted-foreground transition-colors hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
                      >
                        {link.label}
                        <span className="sr-only"> (se abre en una pestaña nueva)</span>
                      </a>
                    ) : (
                      <Link
                        href={link.href}
                        className="text-muted-foreground transition-colors hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
                      >
                        {link.label}
                      </Link>
                    )}
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </nav>

        <p className="mt-8 text-sm text-muted-foreground">
          Modern RPG. Reseñas de juegos RPG hechas con cariño.
        </p>
      </div>
    </footer>
  );
}
