import Link from "next/link";

const PROXIMAMENTE = [
  {
    titulo: "Reseñas",
    texto: "Mi opinión sobre cada RPG, con puntuación y portada.",
  },
  {
    titulo: "Tu opinión",
    texto:
      "Con tu cuenta de GitHub podrás reseñar y puntuar los juegos que jugaste.",
  },
  {
    titulo: "Guías y trivias",
    texto: "Consejos para avanzar y preguntas para probar cuánto sabes.",
  },
];

export default function Home() {
  return (
    <>
      <section className="relative overflow-hidden">
        <div className="hero-glow absolute inset-0" aria-hidden="true" />
        <div className="relative mx-auto w-full max-w-6xl px-4 py-20 sm:py-28">
          <p className="text-sm font-semibold uppercase tracking-[0.14em] text-primary">
            Reseñas de RPG
          </p>
          <h1 className="mt-3 max-w-3xl font-display text-4xl font-bold leading-tight sm:text-6xl">
            Aventuras que valen la partida
          </h1>
          <p className="mt-5 max-w-xl text-lg leading-8 text-muted-foreground">
            Reseñas honestas, guías y trivias para quienes disfrutan de un buen
            RPG, con la opinión de la comunidad.
          </p>
          <Link
            href="/juegos"
            className="mt-8 inline-flex h-11 items-center rounded-md bg-primary px-6 font-semibold text-primary-foreground transition-opacity hover:opacity-90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
          >
            Ver los juegos
          </Link>
        </div>
      </section>

      <section
        aria-labelledby="proximamente"
        className="mx-auto w-full max-w-6xl px-4 pb-20"
      >
        <h2 id="proximamente" className="font-display text-2xl font-bold">
          Lo que viene
        </h2>
        <ul className="mt-6 grid gap-4 sm:grid-cols-3">
          {PROXIMAMENTE.map((item) => (
            <li
              key={item.titulo}
              className="rounded-lg border border-border bg-card p-5 text-card-foreground"
            >
              <h3 className="font-display text-lg font-semibold">
                {item.titulo}
              </h3>
              <p className="mt-2 text-sm leading-6 text-muted-foreground">
                {item.texto}
              </p>
              <span className="mt-4 inline-block rounded-md border border-dashed border-border px-2 py-0.5 text-xs text-muted-foreground">
                Próximamente
              </span>
            </li>
          ))}
        </ul>
      </section>
    </>
  );
}
